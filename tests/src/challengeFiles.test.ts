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

import { expect, it } from "vitest"
import { glob } from "fast-glob"
import { readFile } from "fs/promises"
import type { ChallengePackage } from "../../components/types/challenges"
import type { PeacockLocationsData } from "../../components/types/types"

const allChallengeFiles = await glob("**/*_CHALLENGES.json", {
    cwd: "../contractdata",
})

const locations: PeacockLocationsData = JSON.parse(
    (await readFile("../static/LocationsData.json")).toString(),
)

it("challenge files are keyed by a parent location or a global group", async () => {
    expect(allChallengeFiles.length).toBeGreaterThan(0)

    for (const file of allChallengeFiles) {
        const { meta }: ChallengePackage = JSON.parse(
            (await readFile(`../contractdata/${file}`)).toString(),
        )

        expect(
            meta.Location.startsWith("GLOBAL_") ||
                Object.hasOwn(locations.parents, meta.Location),
            `${file} meta.Location (${meta.Location}) is a parent location or GLOBAL_* group`,
        ).toBe(true)
    }
})
