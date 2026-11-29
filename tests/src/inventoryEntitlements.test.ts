/*
 *     The Peacock Project - a HITMAN server replacement.
 *     Copyright (C) 2021-2025 The Peacock Project Team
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

import { afterEach, describe, expect, test } from "vitest"
import { Controller } from "../../components/controller"
import {
    createControllerInstance,
    testWithFakeFs,
} from "../helpers/testHelpers"
import { loadConfig } from "../mocks/configSwizzleManager"
import { userProfileFactory } from "../factories/userProfile"
import type { GameVersion } from "../../components/types/types"
import {
    type EntitlementRequirement,
    H3_ENTITLEMENT_PLATFORM_IDS,
} from "../../components/ownership"

for (const config of [
    "allunlockables",
    "H2allunlockables",
    "SniperUnlockables",
    "VersusUnlockables",
]) {
    loadConfig(config)
}

const controller: Controller = await createControllerInstance()

afterEach(() => {
    controller.inventoryService.clearInventoryCache()
})

const steam = (entitlement: string) =>
    H3_ENTITLEMENT_PLATFORM_IDS[entitlement].steam

// part of the HITMAN 2 Winter Sports Pack
const SNOWBALL = "PROP_MELEE_SNOWBALL"
// reward of the Greed Enumeration escalation
const GREED_SUIT = "TOKEN_OUTFIT_HERO_GREED_SUIT"

describe("entitlement requirements of HITMAN 3 unlockables", () => {
    function requirementOf(id: string): EntitlementRequirement | undefined {
        return controller.inventoryService["getEntitlementRequirements"]().get(
            id,
        )
    }

    test.each([
        // tagged in the game data
        ["PROP_EXPLOSIVE_PEN_SAMBUCA", [["H3_ET_SAMBUCA"]]],
        // not tagged, and not earned anywhere either
        [SNOWBALL, [["PEACOCK_H2_WINTERSPORTS"]]],
        // challenge rewards take the entitlements of the challenge's contracts
        [GREED_SUIT, [["H3_DEADLYSINS_GREED"]]],
        ["TOKEN_OUTFIT_HERO_HUNTING_SUIT", [["H3_EXPANSION"]]],
        ["PROP_MELEE_A_NEW_BAT", [["TOKEN_OUTFIT_PARIS_CLOWN"]]],
        ["TOKEN_OUTFIT_HERO_PIRATE_SUIT", [["H2_LEGACY_EXPANSION"]]],
        // mastery rewards take the entitlements of the location
        ["PROP_TOOL_GOLD_BAR_SMALL", [["LOCATION_GREEDY"]]],
        ["PROP_MELEE_PIRATE_SABRE", [["LOCATION_OPULENT"]]],
    ])("for %s", (id, requirement) => {
        expect(requirementOf(id)).toEqual(requirement)
    })

    test.each([
        // starting gear
        "TOKEN_FIBERWIRE",
        // mastery reward of a location that everyone has
        "PROP_MELEE_SHOWGLOBE",
        // reward of a challenge that isn't tied to a contract
        "TOKEN_OUTFIT_WET_SUIT",
    ])("%s is not locked", (id) => {
        expect(
            controller.inventoryService.getUnlockableById(id, "h3"),
        ).toBeDefined()
        expect(requirementOf(id)).toBeUndefined()
    })

    test("are only worked out once", () => {
        const service = controller.inventoryService

        expect(service["getEntitlementRequirements"]()).toBe(
            service["getEntitlementRequirements"](),
        )
    })
})

describe("inventories", () => {
    async function inventoryIds(
        gameVersion: GameVersion,
        platformEntitlements: string[],
        completedChallenges: string[] = [],
    ): Promise<Set<string>> {
        const profile = await userProfileFactory
            .forVersion(gameVersion)
            .create()

        profile.Extensions.entP = platformEntitlements
        profile.Extensions.ChallengeProgression ??= {}

        for (const challengeId of completedChallenges) {
            profile.Extensions.ChallengeProgression[challengeId] = {
                Ticked: true,
                Completed: true,
                CurrentState: "Success",
                State: {},
            }
        }

        return new Set(
            controller.inventoryService
                .createInventory(profile.Id, gameVersion)
                .map((item) => item.Unlockable.Id),
        )
    }

    testWithFakeFs("hold back DLC items from players without it", async () => {
        const inventory = await inventoryIds("h3", [])

        expect(inventory.has("TOKEN_FIBERWIRE")).toBe(true)
        expect(inventory.has(SNOWBALL)).toBe(false)
    })

    testWithFakeFs("give DLC items to players that own it", async () => {
        const inventory = await inventoryIds(
            "h3",
            steam("PEACOCK_H2_WINTERSPORTS").slice(),
        )

        expect(inventory.has(SNOWBALL)).toBe(true)
    })

    testWithFakeFs(
        "hold back rewards of content the player doesn't own",
        async () => {
            const greedChallenge =
                controller.challengeService.getChallengesUnlockables("h3")[
                    GREED_SUIT
                ]

            expect(greedChallenge).toBeDefined()

            const withoutDlc = await inventoryIds("h3", [], [greedChallenge])
            const withDlc = await inventoryIds(
                "h3",
                steam("H3_DEADLYSINS_GREED").slice(),
                [greedChallenge],
            )
            const notEarned = await inventoryIds(
                "h3",
                steam("H3_DEADLYSINS_GREED").slice(),
            )

            expect(withoutDlc.has(GREED_SUIT)).toBe(false)
            expect(withDlc.has(GREED_SUIT)).toBe(true)
            expect(notEarned.has(GREED_SUIT)).toBe(false)
        },
    )

    testWithFakeFs(
        "don't check entitlements in HITMAN 2, which is no longer sold",
        async () => {
            const inventory = await inventoryIds("h2", [])

            expect(inventory.has(SNOWBALL)).toBe(true)
        },
    )
})
