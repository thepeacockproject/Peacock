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

import { describe, expect, test } from "vitest"
import type { Unlockable } from "../../components/types/types"
import {
    getEntitlementRequirement,
    H3_ENTITLEMENT_PLATFORM_IDS,
    isDlcUnlockable,
    meetsEntitlementRequirement,
} from "../../components/ownership"

function unlockable(id: string, entitlements?: string[]): Unlockable {
    return {
        Id: id,
        Type: "gear",
        Properties: entitlements ? { Entitlements: entitlements } : {},
    } as Unlockable
}

const steam = (entitlement: string) =>
    H3_ENTITLEMENT_PLATFORM_IDS[entitlement].steam

const epic = (entitlement: string) =>
    H3_ENTITLEMENT_PLATFORM_IDS[entitlement].epic

describe("unlockables that name their entitlement", () => {
    const sambuca = unlockable("PROP_EXPLOSIVE_PEN_SAMBUCA", ["H3_ET_SAMBUCA"])

    test("are DLC unlockables that require it", () => {
        expect(isDlcUnlockable(sambuca)).toBe(true)
        expect(getEntitlementRequirement(sambuca)).toEqual([["H3_ET_SAMBUCA"]])
    })

    test("ignore where they are earned", () => {
        expect(
            getEntitlementRequirement(sambuca, [[], ["LOCATION_OPULENT"]]),
        ).toEqual([["H3_ET_SAMBUCA"]])
    })

    test("can be entitlements themselves", () => {
        // the game uses this suit as the entitlement of its escalation
        const clownSuit = unlockable("TOKEN_OUTFIT_PARIS_CLOWN")

        expect(isDlcUnlockable(clownSuit)).toBe(true)
        expect(getEntitlementRequirement(clownSuit)).toEqual([
            ["TOKEN_OUTFIT_PARIS_CLOWN"],
        ])
    })

    test("can be listed by hand when the game data has nothing", () => {
        // part of the HITMAN 2 Winter Sports Pack
        const snowball = unlockable("PROP_MELEE_SNOWBALL")

        expect(isDlcUnlockable(snowball)).toBe(true)
        expect(getEntitlementRequirement(snowball)).toEqual([
            ["PEACOCK_H2_WINTERSPORTS"],
        ])
    })
})

describe("unlockables that are earned", () => {
    const reward = unlockable("TOKEN_OUTFIT_HERO_GREED_SUIT")

    test("are not DLC unlockables", () => {
        expect(isDlcUnlockable(reward)).toBe(false)
    })

    test("require the entitlements of where they are earned", () => {
        expect(
            getEntitlementRequirement(reward, [["H3_DEADLYSINS_GREED"]]),
        ).toEqual([["H3_DEADLYSINS_GREED"]])
    })

    test("only require the entitlements that we can check", () => {
        expect(
            getEntitlementRequirement(reward, [
                ["TOKEN_OUTFIT_PARIS_CLOWN", "LOCATION_PARIS"],
            ]),
        ).toEqual([["TOKEN_OUTFIT_PARIS_CLOWN"]])
    })

    test("offer every place they are earned in as an alternative", () => {
        expect(
            getEntitlementRequirement(reward, [
                ["LOCATION_OPULENT"],
                ["H3_ET_GREENTINI"],
            ]),
        ).toEqual([["LOCATION_OPULENT"], ["H3_ET_GREENTINI"]])
    })

    test.each([
        ["nowhere", undefined],
        ["somewhere with no entitlements", [[]]],
        ["somewhere we don't check", [["LOCATION_PARIS"]]],
        ["somewhere free as well", [["H3_DEADLYSINS_GREED"], []]],
    ])("require nothing when earned %s", (_, sources) => {
        expect(getEntitlementRequirement(reward, sources)).toBeUndefined()
    })
})

describe("meetsEntitlementRequirement", () => {
    test("accepts either platform", () => {
        const requirement = [["H3_ET_SAMBUCA"]]

        expect(
            meetsEntitlementRequirement(requirement, epic("H3_ET_SAMBUCA")),
        ).toBe(true)
        expect(
            meetsEntitlementRequirement(requirement, steam("H3_ET_SAMBUCA")),
        ).toBe(true)
    })

    test("rejects players without the entitlement", () => {
        const requirement = [["H3_ET_SAMBUCA"]]

        expect(meetsEntitlementRequirement(requirement, [])).toBe(false)
        expect(
            meetsEntitlementRequirement(requirement, steam("H3_ET_LAMBIC")),
        ).toBe(false)
    })

    test("accepts any DLC that grants the entitlement", () => {
        const requirement = [["H3_ET_PENICILLIN_ITEMS"]]

        expect(
            meetsEntitlementRequirement(requirement, steam("H3_ET_PENICILLIN")),
        ).toBe(true)
        expect(
            meetsEntitlementRequirement(requirement, epic("H3_VANITY_SPORT")),
        ).toBe(true)
        expect(
            meetsEntitlementRequirement(requirement, steam("H3_ET_SAMBUCA")),
        ).toBe(false)
    })

    test("needs every entitlement of an alternative", () => {
        const requirement = [["H3_ET_SAMBUCA", "H3_ET_LAMBIC"]]

        expect(
            meetsEntitlementRequirement(requirement, steam("H3_ET_SAMBUCA")),
        ).toBe(false)
        expect(
            meetsEntitlementRequirement(requirement, [
                ...steam("H3_ET_SAMBUCA"),
                ...epic("H3_ET_LAMBIC"),
            ]),
        ).toBe(true)
    })

    test("needs only one of the alternatives", () => {
        const requirement = [["LOCATION_OPULENT"], ["H3_ET_GREENTINI"]]

        expect(
            meetsEntitlementRequirement(requirement, steam("H3_ET_GREENTINI")),
        ).toBe(true)
        expect(
            meetsEntitlementRequirement(requirement, steam("LOCATION_OPULENT")),
        ).toBe(true)
        expect(meetsEntitlementRequirement(requirement, [])).toBe(false)
    })
})
