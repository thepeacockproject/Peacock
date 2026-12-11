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

import { PassThrough } from "stream"
import axios from "axios"
import { describe, expect, it, vi } from "vitest"
import { imageFetchingMiddleware } from "../../components/menus/imageHandler"
import * as flags from "../../components/flags"

vi.mock("axios", () => ({ default: vi.fn() }))

describe("imageFetchingMiddleware", () => {
    it("does not crash when the upstream image stream errors", async () => {
        vi.spyOn(flags, "getFlag").mockReturnValue("ONLINE" as never)

        const upstream = new PassThrough()
        vi.mocked(axios).mockResolvedValue({ data: upstream })

        const res = new PassThrough()
        const destroy = vi.spyOn(res, "destroy")
        res.on("error", () => {})
        Object.assign(res, { header: vi.fn(), status: vi.fn() })

        await imageFetchingMiddleware(
            { url: "/a.png", originalUrl: "/a.png", headers: {} } as never,
            res as never,
        )

        expect(() => upstream.emit("error", new Error("boom"))).not.toThrow()
        expect(destroy).toHaveBeenCalled()
    })
})
