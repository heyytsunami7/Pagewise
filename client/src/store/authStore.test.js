import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// A fake Firebase: tests trigger "login" and "logout" by calling firebase.listener(user).
const firebase = vi.hoisted(() => ({
    listener: null,
    stopListening: vi.fn(),
    currentUser: null,
}));

vi.mock("firebase/auth", () => ({
    getAuth: () => ({
        get currentUser() {
            return firebase.currentUser;
        },
    }),
    GoogleAuthProvider: class { },
    onAuthStateChanged: (_auth, callback) => {
        firebase.listener = callback;
        return firebase.stopListening;
    },
    signInWithEmailAndPassword: vi.fn(),
    createUserWithEmailAndPassword: vi.fn(),
    signInWithPopup: vi.fn(),
    signOut: vi.fn(),
}));
vi.mock("../firebase/firebase.config", () => ({ default: {} }));
vi.mock("../api/client", () => ({ apiFetch: vi.fn(), setTokenGetter: vi.fn() }));

import {
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    signInWithPopup,
    signOut,
} from "firebase/auth";
import { apiFetch, setTokenGetter } from "../api/client";
import { useAuthStore } from "./authStore";

// The store registers this when it loads, so capture it before any mock gets cleared.
const registeredTokenGetter = setTokenGetter.mock.calls[0][0];

const fbUser = (uid) => ({ uid, getIdToken: async () => `token-${uid}` });
const state = () => useAuthStore.getState();

// A promise the test resolves by hand, to look at the store while /me is still pending.
function deferred() {
    let resolve;
    const promise = new Promise((r) => (resolve = r));
    return { promise, resolve };
}

let stop;

beforeEach(() => {
    vi.clearAllMocks();
    firebase.currentUser = null;
    useAuthStore.setState({ user: null, isAdmin: false, loading: true });
    stop = state().init();
});

afterEach(() => {
    stop();
});

describe("authStore: init", () => {
    it("starts loading, with no user", () => {
        expect(state()).toMatchObject({ user: null, isAdmin: false, loading: true });
    });

    it("subscribes once, and can subscribe again after stopping", () => {
        expect(state().init()).toBe(stop);
        stop();
        expect(firebase.stopListening).toHaveBeenCalledTimes(1);
        stop = state().init();
        expect(stop).toEqual(expect.any(Function));
    });
});

describe("authStore: login and logout", () => {
    it("is loading until /me answers, then knows the user is an admin", async () => {
        const pending = deferred();
        apiFetch.mockReturnValue(pending.promise);

        const done = firebase.listener(fbUser("a"));
        expect(state()).toMatchObject({ user: { uid: "a" }, loading: true, isAdmin: false });

        pending.resolve({ isAdmin: true });
        await done;

        expect(apiFetch).toHaveBeenCalledWith("/me");
        expect(state()).toMatchObject({ isAdmin: true, loading: false });
    });

    it("a normal user is not an admin", async () => {
        apiFetch.mockResolvedValue({ isAdmin: false });
        await firebase.listener(fbUser("a"));
        expect(state()).toMatchObject({ isAdmin: false, loading: false });
    });

    it("only an exact true counts as admin", async () => {
        apiFetch.mockResolvedValue({ isAdmin: "yes" });
        await firebase.listener(fbUser("a"));
        expect(state().isAdmin).toBe(false);
    });

    it("stays logged in, but not admin, when /me fails", async () => {
        apiFetch.mockRejectedValue(new Error("API down"));
        await firebase.listener(fbUser("a"));
        expect(state()).toMatchObject({ user: { uid: "a" }, isAdmin: false, loading: false });
    });

    it("logging out clears the user and the admin flag", async () => {
        apiFetch.mockResolvedValue({ isAdmin: true });
        await firebase.listener(fbUser("a"));

        await firebase.listener(null);

        expect(state()).toMatchObject({ user: null, isAdmin: false, loading: false });
    });

    it("ignores a late /me answer after the user logged out", async () => {
        const pending = deferred();
        apiFetch.mockReturnValue(pending.promise);

        const done = firebase.listener(fbUser("a"));
        await firebase.listener(null);
        pending.resolve({ isAdmin: true });
        await done;

        expect(state()).toMatchObject({ user: null, isAdmin: false, loading: false });
    });
});

describe("authStore: actions", () => {
    it("passes login, signup, Google login and logout to Firebase", async () => {
        await state().login("a@b.com", "pw");
        expect(signInWithEmailAndPassword).toHaveBeenCalledWith(expect.anything(), "a@b.com", "pw");

        await state().signup("c@d.com", "pw2");
        expect(createUserWithEmailAndPassword).toHaveBeenCalledWith(expect.anything(), "c@d.com", "pw2");

        await state().loginWithGoogle();
        expect(signInWithPopup).toHaveBeenCalledTimes(1);

        await state().logout();
        expect(signOut).toHaveBeenCalledTimes(1);
    });
});

describe("authStore: tokens", () => {
    it("getToken is null when logged out and the ID token when logged in", async () => {
        expect(await state().getToken()).toBeNull();
        firebase.currentUser = fbUser("a");
        expect(await state().getToken()).toBe("token-a");
    });

    it("registers itself as the API client's token source", async () => {
        firebase.currentUser = fbUser("b");
        expect(await registeredTokenGetter()).toBe("token-b");
    });
});