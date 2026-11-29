/*
 *     The Peacock Project - a HITMAN server replacement.
 *     Copyright (C) 2021-2026 The Peacock Project Team
 *
 *     This program is free software: you can redistribute it and/or modify
 *     it under the terms of the GNU Affero General Public License as published by
 *     the Free Software Foundation, either version 3 of the License, or
 *     (at your option) any later version.
 *
 *     This program is distributed in the hope that it will be useful,
 *     but WITHOUT ANY WARRANTY; without even the implied warranty of
 *     MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 *     GNU Affero General Public License for more details.
 *
 *     You should have received a copy of the GNU Affero General Public License
 *     along with this program.  If not, see <https://www.gnu.org/licenses/>.
 */

import { getConfig, getVersionedConfig } from "./configSwizzleManager"
import type { GameVersion, Unlockable, UserProfile } from "./types/types"
import {
    brokenItems,
    type EntitlementRequirement,
    getEntitlementRequirement,
    isDlcUnlockable,
    meetsEntitlementRequirement,
} from "./ownership"
import type { Controller } from "./controller"
import { getUserData } from "./databaseHandler"
import assert from "assert"
import { getFlag } from "./flags"
import { UnlockableMasteryData } from "./types/mastery"
import { attainableDefaults, defaultSuits } from "./utils"
import { log, LogLevel } from "./loggingInterop"

export const ISOLATED_UNLOCKABLES_EXEMPT = [
    "TOKEN_OUTFIT_HERO_BLACKSPECIAL_SUIT", // Black Streak Suit
    "TOKEN_OUTFIT_HERO_MINININJA_SUIT", // Futo Suit
    "TOKEN_OUTFIT_HERO_FREEDOMFIGHTERS_SUIT", // Freedom Phantom Suit
    "TOKEN_OUTFIT_HERO_LYNCH_SUIT", // Lynch Suit
]

/**
 * An inventory item.
 */
export interface InventoryItem {
    InstanceId: string
    ProfileId: string
    Unlockable: Unlockable
    Properties: Record<string, string>
}

// region InventoryService

export class InventoryService {
    // TODO: What is the overhead of storing inventory objects vs IDs?
    private inventoryUserCache: Map<string, InventoryItem[]> = new Map()

    /**
     * We use maps here instead of objects because we don't want V8 to fall back to
     * slow property lookups.
     */
    private unlockableCaches: Record<GameVersion, Map<string, Unlockable>> = {
        scpc: new Map<string, Unlockable>(),
        h1: new Map<string, Unlockable>(),
        h2: new Map<string, Unlockable>(),
        h3: new Map<string, Unlockable>(),
    }

    /**
     * What a player has to own to be allowed each unlockable, by unlockable ID.
     * Unlockables that anyone may have are not in here.
     * Built the first time it is needed, see {@link getEntitlementRequirements}.
     */
    private entitlementRequirements:
        | Map<string, EntitlementRequirement>
        | undefined

    constructor(private readonly controller: Controller) {}

    /**
     * Clears a user's inventory.
     *
     * @param userId The user's ID.
     */
    clearInventoryFor(userId: string): void {
        this.inventoryUserCache.delete(userId)
    }

    /**
     * Clears the entire inventory cache.
     */
    clearInventoryCache(): void {
        this.inventoryUserCache.clear()
        this.entitlementRequirements = undefined
    }

    /**
     * Works out which unlockables are locked behind an entitlement.
     *
     * An unlockable either names its entitlements itself, or takes them from
     * where it is earned. (E.g. challenge drop -> the challenge's contracts ->
     * contract entitlements.)
     */
    private getEntitlementRequirements(): Map<string, EntitlementRequirement> {
        if (this.entitlementRequirements) {
            return this.entitlementRequirements
        }

        const gameVersion: GameVersion = "h3"
        const { challengeService, masteryService } = this.controller

        /** Unlockable ID to the entitlements of each place it is earned in. */
        const sources = new Map<string, string[][]>()

        const addSource = (unlockableId: string, entitlements: string[]) => {
            if (!sources.has(unlockableId)) {
                sources.set(unlockableId, [])
            }

            sources.get(unlockableId)!.push(entitlements)
        }

        const contractEntitlements = new Map<string, string[]>()

        const getContractEntitlements = (contractId: string): string[] => {
            if (!contractEntitlements.has(contractId)) {
                contractEntitlements.set(
                    contractId,
                    this.controller.resolveContract(contractId, gameVersion)
                        ?.Metadata.Entitlements ?? [],
                )
            }

            return contractEntitlements.get(contractId)!
        }

        for (const challengeId of challengeService.getChallengeIds(
            gameVersion,
        )) {
            const challenge = challengeService.getChallengeById(
                challengeId,
                gameVersion,
            )

            if (!challenge?.Drops?.length) {
                continue
            }

            const contractIds = challenge.InclusionData?.ContractIds ?? []

            // A challenge that isn't tied to specific contracts can be done
            // anywhere, as far as we can tell, so it needs no entitlements.
            const challengeSources =
                contractIds.length > 0
                    ? contractIds.map(getContractEntitlements)
                    : [[]]

            for (const dropId of challenge.Drops) {
                for (const entitlements of challengeSources) {
                    addSource(dropId, entitlements)
                }
            }
        }

        // make sure the unlockables are loaded
        this.getUnlockableById("", gameVersion)

        const requirements = new Map<string, EntitlementRequirement>()

        for (const unlockable of this.unlockableCaches[gameVersion].values()) {
            if (!unlockable.Properties) {
                continue
            }

            const mastery = masteryService.getMasteryForUnlockable(
                unlockable,
                gameVersion,
            )

            if (mastery) {
                addSource(
                    unlockable.Id,
                    this.getUnlockableById(mastery.Location, gameVersion)
                        ?.Properties.Entitlements ?? [],
                )
            }

            const requirement = getEntitlementRequirement(
                unlockable,
                sources.get(unlockable.Id),
            )

            if (requirement) {
                requirements.set(unlockable.Id, requirement)
            }
        }

        log(
            LogLevel.DEBUG,
            `${requirements.size} unlockables are locked behind an entitlement`,
        )

        this.entitlementRequirements = requirements
        return requirements
    }

    /**
     * Get an unlockable by its ID, lazy-loading the unlockable cache if necessary.
     *
     * @param id The unlockable's ID.
     * @param gameVersion The current game version.
     * @see getUnlockablesById
     */
    getUnlockableById(
        id: string,
        gameVersion: GameVersion,
    ): Unlockable | undefined {
        if (this.unlockableCaches[gameVersion].size === 0) {
            // no data is loaded yet (to save memory), so load it now
            let unlockables = getVersionedConfig<readonly Unlockable[]>(
                "allunlockables",
                gameVersion,
                false,
            )

            if (["h2", "h3"].includes(gameVersion)) {
                unlockables = [
                    ...unlockables,
                    ...getConfig<readonly Unlockable[]>(
                        "SniperUnlockables",
                        false,
                    ),
                    ...getConfig<readonly Unlockable[]>(
                        "VersusUnlockables",
                        false,
                    ),
                ]
            }

            for (const unlockable of unlockables) {
                this.unlockableCaches[gameVersion].set(
                    unlockable.Id,
                    unlockable,
                )
            }

            log(
                LogLevel.DEBUG,
                `Lazy-loaded ${unlockables.length} unlockables for ${gameVersion}`,
            )
        }

        return this.unlockableCaches[gameVersion].get(id)
    }

    /**
     * Multi-getter for unlockables.
     *
     * @param ids The unlockable IDs to get.
     * @param gameVersion The current game version.
     * @see getUnlockableById
     */
    getUnlockablesById(
        ids: string[],
        gameVersion: GameVersion,
    ): (Unlockable | undefined)[] {
        return ids.map((id) => this.getUnlockableById(id, gameVersion))
    }

    /**
     * Gets the default suit for a given sub-location and parent location.
     * Priority is given to the sub-location, then the parent location, then 47's signature suit.
     */
    getDefaultSuitFor(
        subLocation: Unlockable,
        gameVersion: GameVersion,
        suitOverride?: string | undefined,
    ): string {
        type Cast = keyof typeof defaultSuits
        return suitOverride && this.getUnlockableById(suitOverride, gameVersion)
            ? suitOverride
            : defaultSuits[subLocation.Id as Cast] ||
                  defaultSuits[subLocation.Properties.ParentLocation as Cast] ||
                  "TOKEN_OUTFIT_HITMANSUIT"
    }

    /**
     * Given an inventory and a sublocation, returns a new inventory with
     * the default suit for the sublocation added if it is not already present.
     */
    private updateWithDefaultSuit(
        profileId: string,
        gameVersion: GameVersion,
        inv: InventoryItem[],
        sublocation?: Unlockable,
        suitOverride?: string | undefined,
    ): InventoryItem[] {
        if (!sublocation) {
            return inv
        }

        // Yes this is slow. We should organize the unlockables into a { [Id: string]: Unlockable } map.
        const locationSuit = this.getUnlockableById(
            this.getDefaultSuitFor(sublocation, gameVersion, suitOverride),
            gameVersion,
        )

        if (!locationSuit) {
            return inv
        }

        // We need to add a suit, so need to copy the cache to prevent modifying it.
        const newInv = [...inv]

        // check if any inventoryItem's unlockable is the default suit for the sublocation
        if (newInv.every((i) => i.Unlockable.Id !== locationSuit.Id)) {
            // if not, add it
            newInv.push({
                InstanceId: locationSuit.Guid,
                ProfileId: profileId,
                Unlockable: locationSuit,
                Properties: {},
            })
        }

        return newInv
    }

    /**
     * Filters unlocked unlockables
     */
    private filterUnlockedContent(
        userProfile: UserProfile,
        packagedUnlocks: Map<string, boolean>,
        challengesUnlockables: Record<string, string>,
        gameVersion: GameVersion,
    ) {
        return (acc: [Unlockable[], Unlockable[]], unlockable: Unlockable) => {
            let unlockableChallengeId: string
            let unlockableMasteryData: UnlockableMasteryData | undefined
            const contractDropIds = this.controller.getInternalContractDropIds()
            const grantContractDrop =
                contractDropIds.has(unlockable.Id) &&
                (!getFlag("enableSpoilerAlerts") ||
                    userProfile.Extensions.PeacockUnlockedContractDrops.includes(
                        unlockable.Id,
                    ))

            // Handles unlockables that belong to a package or unlocked gear from evergreen
            if (packagedUnlocks.has(unlockable.Id)) {
                if (packagedUnlocks.get(unlockable.Id)) {
                    acc[0].push(unlockable)
                }
            }

            // Handles packages
            else if (
                unlockable.Type === "package" &&
                (!contractDropIds.has(unlockable.Id) || grantContractDrop)
            ) {
                for (const pkgUnlockableId of unlockable.Properties.Unlocks ||
                    []) {
                    packagedUnlocks.set(pkgUnlockableId, true)
                }

                acc[0].push(unlockable)
            }

            // If the unlockable is challenge reward, check if user has the challenge completed
            else if (
                (unlockableChallengeId = challengesUnlockables[unlockable.Id])
            ) {
                const challenge =
                    userProfile.Extensions?.ChallengeProgression?.[
                        unlockableChallengeId
                    ]

                if (challenge?.Completed) acc[0].push(unlockable)
            }

            // If the unlockable is mastery locked, checks if its unlocked based on user location progression
            else if (
                (unlockableMasteryData =
                    this.controller.masteryService.getMasteryForUnlockable(
                        unlockable,
                        gameVersion,
                    ))
            ) {
                const locationData =
                    this.controller.progressionService.getMasteryProgressionForLocation(
                        userProfile,
                        unlockableMasteryData.Location,
                        unlockableMasteryData.SubPackageId,
                    )

                assert.ok(
                    locationData,
                    `location ${unlockableMasteryData.Location} (subPackageId: ${unlockableMasteryData.SubPackageId}) not found`,
                )

                const canUnlock =
                    locationData.Level >= unlockableMasteryData.Level

                if (canUnlock && unlockable.Type !== "evergreenmastery") {
                    acc[0].push(unlockable)
                }

                // If the unlock is an evergreen package, adds its unlockables to the list
                if (
                    unlockable.Type === "evergreenmastery" &&
                    unlockable.Properties.Unlocks
                )
                    for (const evergreenGearId of unlockable.Properties
                        .Unlocks) {
                        packagedUnlocks.set(evergreenGearId, canUnlock)
                    }
            } else {
                const isEvergreen =
                    unlockable.Type === "evergreenmastery" ||
                    unlockable.Subtype === "evergreen"
                const isDeluxe = isDlcUnlockable(unlockable)

                if (isEvergreen || isDeluxe || grantContractDrop) {
                    acc[0].push(unlockable)
                } else if (
                    ISOLATED_UNLOCKABLES_EXEMPT.includes(unlockable.Id) ||
                    (getFlag("enableIsolatedUnlockables") &&
                        // Do not give or remove contract drops here
                        !contractDropIds.has(unlockable.Id))
                ) {
                    /**
                     *  List of untracked items when they are enabled (to award to user until they are tracked to corresponding challenges)
                     */
                    acc[1].push(unlockable)
                }
            }

            return acc
        }
    }

    /**
     * Filters allowed unlockables
     */
    private filterAllowedContent(gameVersion: GameVersion, entP: string[]) {
        // The older games are no longer sold, so there is nothing to own in
        // them and everyone gets everything.
        const requirements =
            gameVersion === "h3" ? this.getEntitlementRequirements() : undefined

        return function (unlockContainer?: {
            InstanceId: string
            ProfileId: string
            Unlockable: Unlockable
            Properties: object
        }) {
            if (!unlockContainer) {
                return false
            }

            // filter out level-specific disguises
            if (gameVersion === "h3") {
                if (unlockContainer.Unlockable.SubType === "disguise")
                    return false
            } else {
                if (
                    unlockContainer.Unlockable.Type === "disguise" &&
                    !unlockContainer.Unlockable.Properties.OrderIndex
                ) {
                    return false
                }
            }

            if (gameVersion === "h1") {
                return true
            }

            if (!entP) {
                return false
            }

            if (unlockContainer.Unlockable.Type === "evergreenmastery") {
                return false
            }

            const requirement = requirements?.get(unlockContainer.Unlockable.Id)

            return (
                !requirement || meetsEntitlementRequirement(requirement, entP)
            )
        }
    }

    /**
     * Generate a player's inventory with unlockables.
     * @param profileId  The profile ID of the player
     * @param gameVersion  The game version
     * @param sublocation  The sublocation to generate the inventory for. Used to award default suits for the sublocation. Defaulted to undefined.
     * @param suitOverride A default suit override for this contract. Defaulted to undefined.
     * @returns The player's inventory
     */
    createInventory(
        profileId: string,
        gameVersion: GameVersion,
        sublocation: Unlockable | undefined = undefined,
        suitOverride?: string | undefined,
    ): InventoryItem[] {
        if (this.inventoryUserCache.has(profileId)) {
            return this.updateWithDefaultSuit(
                profileId,
                gameVersion,
                this.inventoryUserCache.get(profileId)!,
                sublocation,
                suitOverride,
            )
        }

        // Get user data to check on location progression
        const userProfile = getUserData(profileId, gameVersion)

        // add all unlockables to player's inventory
        const allunlockables = [
            ...getVersionedConfig<Unlockable[]>(
                "allunlockables",
                gameVersion,
                true,
            ),
            ...getConfig<Unlockable[]>("SniperUnlockables", true),
            ...getConfig<Unlockable[]>("VersusUnlockables", true),
        ].filter(
            (u) =>
                u.Properties && // remove broken unlockables with no properties
                u.Type !== "location", // locations do not go in inventory
        )

        let unlockables: Unlockable[] = allunlockables

        if (getFlag("enableMasteryProgression")) {
            const packagedUnlocks: Map<string, boolean> = new Map()

            const challengesUnlockables =
                this.controller.challengeService.getChallengesUnlockables(
                    gameVersion,
                )

            /**
             * Separates unlockable types and lookup for progression level
             * on unlockables that are locked behind mastery progression level
             */
            const [unlockedItems, otherItems]: [Unlockable[], Unlockable[]] =
                allunlockables
                    // Sorts packages and evergreen gear wrappers first, so related unlockables can be targeted after
                    .sort((_, b) =>
                        b.Type === "package" ||
                        (b.Type === "evergreenmastery" && b.Properties.Unlocks)
                            ? 1
                            : -1,
                    )
                    .reduce(
                        this.filterUnlockedContent(
                            userProfile,
                            packagedUnlocks,
                            challengesUnlockables,
                            gameVersion,
                        ),
                        [[], []],
                    )

            unlockables = [...unlockedItems, ...otherItems]
        }

        // If getDefaultSuits is turned off, then only give attainable suits and lock everything else.
        // The mastery check has already locked any unattained attainable suits,
        // and location-wide default suits will be given afterwards.
        const defaults = Object.values(defaultSuits)

        if (!getFlag("getDefaultSuits")) {
            unlockables = unlockables.filter(
                (u) =>
                    !defaults.includes(u.Id) ||
                    attainableDefaults(gameVersion).includes(u.Id),
            )
        }

        const filtered = unlockables
            .map((unlockable) => {
                if (brokenItems.includes(unlockable.Guid)) {
                    return undefined
                }

                unlockable.GameAsset = null
                unlockable.DisplayNameLocKey = `UI_${unlockable.Id}_NAME`
                return {
                    InstanceId: unlockable.Guid,
                    ProfileId: profileId,
                    Unlockable: unlockable,
                    Properties: {},
                }
            })
            // filter again, this time removing legacy unlockables
            .filter(
                this.filterAllowedContent(
                    gameVersion,
                    userProfile.Extensions.entP,
                ),
            ) as InventoryItem[]

        for (const unlockable of filtered) {
            unlockable!.ProfileId = profileId
        }

        this.inventoryUserCache.set(profileId, filtered)

        // It is highly unlikely that we need to add a suit but we don't have the inventory in cache, but just in case
        return this.updateWithDefaultSuit(
            profileId,
            gameVersion,
            filtered,
            sublocation,
        )
    }

    grantDrops(
        profileId: string,
        drops: Unlockable[],
        gameVersion: GameVersion,
    ): void {
        if (!this.inventoryUserCache.has(profileId)) {
            assert.fail(`User ${profileId} does not have an inventory??!`)
        }

        if (!getFlag("enableMasteryProgression")) {
            // mastery is disabled, everything is already unlocked, don't double-unlock
            return
        }

        drops = drops.filter(
            (drop) =>
                drop.Type !== "evergreenmastery" &&
                // Remove drop if it is already in the cache
                !this.inventoryUserCache
                    .get(profileId)!
                    .some((e) => e.InstanceId === drop.Guid),
        )

        if (drops.length === 0) {
            return
        }

        const userData = getUserData(profileId, gameVersion)

        for (const drop of drops) {
            // If there is a package in the drop, call grantDrops on its unlocks
            if (drop.Properties.Unlocks) {
                this.grantDrops(
                    profileId,
                    this.getUnlockablesById(
                        drop.Properties.Unlocks,
                        gameVersion,
                    ).filter(Boolean) as Unlockable[],
                    gameVersion,
                )
            }

            // If it is a contract drop, save the id into userdata
            if (
                this.controller.getInternalContractDropIds().has(drop.Id) &&
                !userData.Extensions.PeacockUnlockedContractDrops.includes(
                    drop.Id,
                )
            ) {
                userData.Extensions.PeacockUnlockedContractDrops.push(drop.Id)
            }
        }

        const inventoryItems: InventoryItem[] = drops.map((unlockable) => ({
            InstanceId: unlockable.Guid,
            ProfileId: profileId,
            Unlockable: unlockable,
            Properties: {},
        }))

        this.inventoryUserCache.set(profileId, [
            ...new Set([
                ...(this.inventoryUserCache.get(profileId) || []),
                ...inventoryItems,
            ]),
        ])
    }
}
