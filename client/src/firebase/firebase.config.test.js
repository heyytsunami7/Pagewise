import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const firebase = vi.hoisted(() => ({ initializeApp: vi.fn((config) => ({ options: config })) }));
vi.mock("firebase/app", () => firebase);

// the module reads its setting once, when it is first loaded, so each test loads it fresh
const load = async (value) => {
    vi.stubEnv("VITE_FIREBASE_CONFIG", value);
    vi.resetModules();
    return import("./firebase.config");
};

beforeEach(() => firebase.initializeApp.mockClear());
afterEach(() => vi.unstubAllEnvs());

describe("firebase config", () => {
    it("starts Firebase with the config from the environment", async () => {
        const { default: app } = await load('{"apiKey":"k","projectId":"p"}');
        expect(firebase.initializeApp).toHaveBeenCalledWith({ apiKey: "k", projectId: "p" });
        expect(app.options.projectId).toBe("p");
    });

    it("says what is wrong when the config is missing, empty or not JSON", async () => {
        for (const value of ["", "{}", "not json", '{"projectId":"p"}']) {
            await expect(load(value)).rejects.toThrow(/VITE_FIREBASE_CONFIG is missing, not valid JSON, or has no apiKey/);
        }
        expect(firebase.initializeApp).not.toHaveBeenCalled();
    });
});
