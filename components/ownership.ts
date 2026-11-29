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

import type { GameVersion, Unlockable } from "./types/types"

/**
 * The platform (store) IDs that grant an in-game entitlement.
 */
export type PlatformEntitlementIds = {
    /** Epic Games Store catalog item IDs. */
    epic: readonly string[]
    /** Steam app/DLC IDs. */
    steam: readonly string[]
}

// Epic editions and passes that bundle several of the entitlements below.
const EPIC_WOA_STANDARD = "a3509775467d4d6a8a7adffe518dc204"
const EPIC_WOA_DELUXE = "84a1a6fda4fb48afbb78ee9b2addd475"
const EPIC_H2_EXECUTIVE = "6408de14f7dc46b9a33adcf6cbc4d159"

/** The HITMAN 2 Expansion Pass, as sold for HITMAN 3. */
const H2_EXPANSION: PlatformEntitlementIds = {
    epic: ["afa4b921503f43339c360d4b53910791", EPIC_WOA_DELUXE],
    steam: ["1829590"],
}

/** The HITMAN (2016) Game of the Year upgrade, as sold for HITMAN 3. */
const H1_GOTY: PlatformEntitlementIds = {
    epic: ["894d1e6771044f48a8fdde934b8e443a", EPIC_WOA_STANDARD],
    steam: ["1843460", "1829595"],
}

export const H3_ENTITLEMENT_PLATFORM_IDS: Readonly<
    Record<string, PlatformEntitlementIds>
> = {
    // HITMAN 2 Expansion Pass: New York, Haven Island and what is earned there.
    H2_LEGACY_EXPANSION: H2_EXPANSION,
    LOCATION_GREEDY: H2_EXPANSION,
    LOCATION_OPULENT: H2_EXPANSION,
    // HITMAN (2016) Game of the Year suits. The game uses the suits themselves
    // as the entitlements of the escalations that come with them.
    TOKEN_OUTFIT_PARIS_CLOWN: H1_GOTY,
    TOKEN_OUTFIT_HOKKAIDO_COWBOY: H1_GOTY,
    TOKEN_OUTFIT_MARRAKESH_DARK_SNIPER: H1_GOTY,
    // HITMAN 3 Deluxe Pack.
    H3_EXPANSION: {
        epic: ["bc610b36c75442299edcbe99f6f0fb60", EPIC_WOA_DELUXE],
        steam: ["1829591"],
    },
    // HITMAN 3 Seven Deadly Sins.
    H3_DEADLYSINS_GREED: {
        epic: ["0e8632b4cdfb415e94291d97d727b98d", EPIC_WOA_DELUXE],
        steam: ["1829580"],
    },
    H3_DEADLYSINS_PRIDE: {
        epic: ["3f9adc216dde44dda5e829f11740a0a2", EPIC_WOA_DELUXE],
        steam: ["1829581"],
    },
    H3_DEADLYSINS_SLOTH: {
        epic: ["aece009ff59441c0b526f8aa69e24cfb", EPIC_WOA_DELUXE],
        steam: ["1829582"],
    },
    H3_DEADLYSINS_LUST: {
        epic: ["dfe5aeb89976450ba1e0e2c208b63d33", EPIC_WOA_DELUXE],
        steam: ["1829583"],
    },
    H3_DEADLYSINS_GLUTTONY: {
        epic: ["30107bff80024d1ab291f9cd3bac9fac", EPIC_WOA_DELUXE],
        steam: ["1829584"],
    },
    H3_DEADLYSINS_ENVY: {
        epic: ["0403062df0d347619c8dcf043c65c02e", EPIC_WOA_DELUXE],
        steam: ["1829585"],
    },
    H3_DEADLYSINS_WRATH: {
        epic: ["9e936ed2507a473db6f53ad24d2da587", EPIC_WOA_DELUXE],
        steam: ["1829586"],
    },
    // Packs that have no entitlement at all in the game data. These keys are
    // made up by Peacock, see `UNTAGGED_UNLOCKABLES`.
    PEACOCK_H2_WINTERSPORTS: H2_EXPANSION,
    PEACOCK_H2_EXECUTIVE: {
        epic: [EPIC_H2_EXECUTIVE, ...H2_EXPANSION.epic],
        steam: H2_EXPANSION.steam,
    },
    PEACOCK_H2_SMARTCASUAL: {
        epic: [EPIC_H2_EXECUTIVE, ...H2_EXPANSION.epic],
        steam: H2_EXPANSION.steam,
    },
    PEACOCK_H1_REQUIEM: {
        epic: ["e698e1a4b63947b0bc9349a5ae2dc015", EPIC_WOA_STANDARD],
        steam: ["1843460"],
    },
    PEACOCK_H3_TRINITY: {
        epic: ["5d06a6c6af9b4875b3530d5328f61287"],
        steam: ["1829596"],
    },
    // Everything newer is tagged in the game data.
    H3_VANITY_MAKESHIFTSCRAP: {
        epic: ["08d2bc4d20754191b6c488541d2b4fa1"],
        steam: ["2184791"],
    },
    H3_VANITY_CONCRETEART: {
        epic: ["a1e9a63fa4f3425aa66b9b8fa3c9cc35"],
        steam: ["2184790"],
    },
    H3_ET_SAMBUCA: {
        epic: ["9220c020262f420da06eb46a4b1ce86f"],
        steam: ["2828470"],
    },
    H3_ET_PENICILLIN: {
        epic: ["6cdf07da030d4f66acd50eaf3cd234c7"],
        steam: ["2973650"],
    },
    // because the original Penicillin DLC got delisted, you can either own the
    // items through that DLC, or by the sports pack which also has its items
    H3_ET_PENICILLIN_ITEMS: {
        epic: [
            "6cdf07da030d4f66acd50eaf3cd234c7",
            "16bcef4f91674b00ba3d7f2d4f629cec",
        ],
        steam: ["2973650", "4542910"],
    },
    H3_ET_TOMORROWLAND: {
        epic: ["f04198e0ffcf49079b5ec77bb6b66891"],
        steam: ["3110360"],
    },
    H3_ET_LAMBIC: {
        epic: ["70a9afcc8de84b6ab0f2b45b2018559b"],
        steam: ["3254350"],
    },
    H3_ET_FRENCHMARTINI: {
        epic: ["256eeeb3d8044aa1840e1606d268e0b2"],
        steam: ["3711140"],
    },
    H3_ET_BAIJU: {
        epic: ["04cb1b3e5b424308be25236f6bc1b2fb"],
        steam: ["3957470"],
    },
    H3_ET_BELLINI: {
        epic: ["0047ddcd5e6846e881f1037c1416e3d9"],
        steam: ["4097630"],
    },
    H3_ET_FILUR: {
        epic: ["b135c766d25948c39d7dd316dbc4db53"],
        steam: ["4328240"],
    },
    H3_VANITY_SPORT: {
        epic: ["16bcef4f91674b00ba3d7f2d4f629cec"],
        steam: ["4542910"],
    },
    H3_ET_POMADA: {
        epic: ["d51a3a65928841d5b4cabad20a865006"],
        steam: ["4621250"],
    },
    H3_VANITY_EG04: {
        epic: ["7b3bf47c436644ea8fea4f95317d431c"],
        steam: ["4944070"],
    },
    H3_ET_GREENTINI: {
        epic: ["d396d245e23a401b8422116db9026a27"],
        steam: ["4911210"],
    },
    H3_VANITY_EG05: {
        epic: ["34cd5f9f19ab44cc8766089dab207bf0"],
        steam: ["5235600"],
    },
    H3_ET_SHAMROCK: {
        epic: ["4bbcb2ba387642e694d3c9c9b74b4919"],
        steam: ["5235590"],
    },
    H3_VANITY_EG06: {
        epic: ["87468ebe8a6e4fc98a4517ca8480d51a"],
        steam: ["5494910"],
    },
}

/**
 * The few unlockables whose entitlement can't be worked out from the game
 * data: they predate `Properties.Entitlements`, and they are simply handed to
 * owners instead of being a challenge or mastery reward, so there is no
 * contract or location to take the entitlement from.
 *
 * Keyed by the entitlement (see `H3_ENTITLEMENT_PLATFORM_IDS`) they need.
 * None of this has changed since 2021, new content doesn't end up here.
 */
const UNTAGGED_UNLOCKABLES: Readonly<Record<string, readonly string[]>> = {
    // HITMAN 2 - Winter Sports Pack
    PEACOCK_H2_WINTERSPORTS: [
        "TOKEN_OUTFIT_ARCTICPACK_SUIT",
        "PROP_CONTAINER_SUITCASE_ARCTIC_TOOL_BOX",
        "PROP_MELEE_SNOWBALL",
        "PROP_MELEE_QUICKDRAW",
        "PROP_MELEE_PITON",
    ],
    // HITMAN 2 - Executive Pack
    PEACOCK_H2_EXECUTIVE: [
        "FIREARMS_HERO_PISTOL_TACTICAL_ICA_19_BLACK_LILLY",
        "TOKEN_OUTFIT_MIDNIGHT_BLACK_COLLECTORS",
        "PROP_CONTAINER_SUITCASE_ICA_DELUXE",
    ],
    // HITMAN 2 - Smart Casual Pack
    PEACOCK_H2_SMARTCASUAL: [
        "TOKEN_OUTFIT_URBAN_CLASSIC",
        "PROP_DEVICE_ICA_REMOTE_FLASH_PHONE",
        "PROP_MELEE_BLACK_PHONE_CORD",
    ],
    // HITMAN (2016) - Requiem Pack
    PEACOCK_H1_REQUIEM: [
        "TOKEN_OUTFIT_LEGACY_HERO_REQUIEMSUIT",
        "PROP_DEVICE_SONYPREORDER_WHITE_RUBBERDUCK_REMOTE_EXPLOSIVE",
        "FIREARMS_HERO_PISTOL_TACTICAL_015_SU_SKIN05",
    ],
    // HITMAN 3 - Trinity Pack
    PEACOCK_H3_TRINITY: [
        "TOKEN_OUTFIT_HERO_BIRTH_SUIT",
        "FIREARMS_PISTOL_BIRTH_BALLER",
        "PROP_CONTAINER_SUITCASE_BIRTH",
        "TOKEN_OUTFIT_HERO_LIFE_SUIT",
        "FIREARMS_PISTOL_LIFE_BALLER",
        "PROP_CONTAINER_SUITCASE_LIFE",
        "FIREARMS_PISTOL_DEATH_BALLER",
        "TOKEN_OUTFIT_HERO_DEATH_SUIT",
        "PROP_CONTAINER_SUITCASE_DEATH",
    ],
    // The starting suits of New York and Haven Island
    LOCATION_GREEDY: ["TOKEN_OUTFIT_GREEDY_HERO_GREEDYSUIT"],
    LOCATION_OPULENT: ["TOKEN_OUTFIT_OPULENT_HERO_OPULENTSUIT"],
}

const UNTAGGED_UNLOCKABLE_ENTITLEMENTS = new Map<string, string>()

for (const [entitlement, unlockables] of Object.entries(UNTAGGED_UNLOCKABLES)) {
    for (const id of unlockables) {
        UNTAGGED_UNLOCKABLE_ENTITLEMENTS.set(id, entitlement)
    }
}

const PLATFORM_IDS_BY_ENTITLEMENT = new Map<string, readonly string[]>(
    Object.entries(H3_ENTITLEMENT_PLATFORM_IDS).map(([entitlement, ids]) => [
        entitlement,
        [...ids.epic, ...ids.steam],
    ]),
)

/**
 * What a player has to own to be allowed an unlockable: a list of
 * alternatives, each of which is a list of in-game entitlements.
 * The player needs every entitlement of at least one alternative.
 */
export type EntitlementRequirement = readonly (readonly string[])[]

/**
 * Gets the entitlements that an unlockable asks for by itself, without
 * looking at where it is earned. Entitlements that we have no platform IDs
 * for are left out.
 */
function getOwnEntitlements(unlockable: Unlockable): string[] {
    const untagged = UNTAGGED_UNLOCKABLE_ENTITLEMENTS.get(unlockable.Id)

    if (untagged) {
        return [untagged]
    }

    // Some unlockables are entitlements in their own right.
    if (PLATFORM_IDS_BY_ENTITLEMENT.has(unlockable.Id)) {
        return [unlockable.Id]
    }

    return (unlockable.Properties.Entitlements ?? []).filter((entitlement) =>
        PLATFORM_IDS_BY_ENTITLEMENT.has(entitlement),
    )
}

/**
 * Checks if an unlockable is part of a DLC, meaning it is given to players
 * that own the DLC rather than being unlocked through gameplay.
 *
 * @param unlockable The unlockable.
 */
export function isDlcUnlockable(unlockable: Unlockable): boolean {
    return getOwnEntitlements(unlockable).length > 0
}

/**
 * Works out what a player has to own to be allowed an unlockable.
 *
 * This is meant to be called once per unlockable, with the result being kept
 * (see `InventoryService`), not every time an inventory is built.
 *
 * @param unlockable The unlockable.
 * @param sources The ways the unlockable can be earned: one entry for each
 *                contract of a challenge that rewards it and for each mastery
 *                track that rewards it, holding the entitlements needed to
 *                play that contract or location.
 * @returns The requirement, or undefined if there isn't one that we can check.
 */
export function getEntitlementRequirement(
    unlockable: Unlockable,
    sources?: readonly (readonly string[])[],
): EntitlementRequirement | undefined {
    const own = getOwnEntitlements(unlockable)

    if (own.length > 0) {
        return [own]
    }

    if (!sources?.length) {
        return undefined
    }

    const alternatives: string[][] = []

    for (const source of sources) {
        const entitlements = source.filter((entitlement) =>
            PLATFORM_IDS_BY_ENTITLEMENT.has(entitlement),
        )

        if (entitlements.length === 0) {
            // It can be earned somewhere that we don't lock, so it is free.
            return undefined
        }

        alternatives.push(entitlements)
    }

    return alternatives
}

/**
 * Checks if a player's platform entitlements satisfy a requirement.
 *
 * @param requirement The requirement, from {@link getEntitlementRequirement}.
 * @param platformEntitlements The platform entitlements that the player owns.
 */
export function meetsEntitlementRequirement(
    requirement: EntitlementRequirement,
    platformEntitlements: readonly string[],
): boolean {
    return requirement.some((alternative) =>
        alternative.every((entitlement) =>
            PLATFORM_IDS_BY_ENTITLEMENT.get(entitlement)?.some((id) =>
                platformEntitlements.includes(id),
            ),
        ),
    )
}

export const brokenItems = [
    // duped dart gun (thanks IOI)
    "835ad050-6d19-4e94-80b1-f5cec9815ba3",
    // broken blood money suit
    "051825b9-44f2-4b3d-8ab1-8d4a07393c76",
    // eiffel tower melee weapon
    "a8a8f0da-a69b-428d-b8c1-faf8660ec318",
    // PROP_DEVICE_REMOTE_EXPLOSIVE_ANCESTRAL (doesn't exist as of 3.140)
    "099afc37-609b-48c9-9278-d3389b45829b",
    // Remove TOKEN_OUTFIT_NEWZEALAND_HERO_NEWZEALANDSUIT, which is the New Zealand default suit.
    // Duplicate of TOKEN_OUTFIT_WET_SUIT, which is an unlock of The Mills Reverie challenge.
    // It will still be added to the user's inventory as New Zealand's default suit (filtered out here for when getDefaultSuits is enabled).
    "3a4bcbbf-d451-4853-8a85-649120e384df",
    // Remove TOKEN_OUTFIT_COLORADO_HERO_RABIESSUIT
    // Duplicate of TOKEN_OUTFIT_COLORADO_HERO_COLORADOSUIT.
    "e3234256-c061-48e6-b543-008d990affa1",
    // Remove TOKEN_OUTFIT_HOKKAIDO_HERO_FLUSUIT
    // Duplicate of TOKEN_OUTFIT_GREENLAND_HERO_TRAININGSUIT.
    "86c32734-a879-41e6-bd4e-6af1a95f1127",
    // Remove TOKEN_OUTFIT_HERO_EASTER_RAVER_BUNNY_SUIT
    // Duplicate of TOKEN_OUTFIT_HERO_EASTER_SUIT.
    "da4f6106-0585-4a69-815d-51336d581a9b",
]

/**
 * Translates entitlements from HITMAN 3's values to an older game's values.
 *
 * @param newGameVersion Either "h1" or "h2".
 * @param entitlements The entitlements array.
 * @returns The translated entitlements.
 */
export function translateEntitlements(
    newGameVersion: GameVersion,
    entitlements: string[] | undefined | null,
): string[] {
    const newEntitlements: string[] = []

    if (!Array.isArray(entitlements)) {
        return []
    }

    if (
        newGameVersion === "h1" &&
        entitlements.includes("H1_LEGACY_EXPANSION")
    ) {
        newEntitlements.push("GOTY_PATIENT_ZERO")
    }

    return newEntitlements
}
