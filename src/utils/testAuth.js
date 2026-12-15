export const TEST_USER_STORAGE_KEY = "cat_helper_test_user";
export const TEST_PROFILE_STORAGE_KEY = "cat_helper_test_profile";
export const TEST_ACCOUNT = {
  username: "kaito",
  password: "1234",
};
export const TEST_AUTH_EVENT = "cat-helper-test-auth";

const TEST_USER = Object.freeze({
  id: "00000000-0000-4000-8000-000000000001",
  email: "kaito@test.local",
  user_metadata: {
    username: "kaito",
    full_name: "Kaito",
    display_name: "Kaito",
    test_account: true,
  },
  isTestUser: true,
});

const hasWindow = () => typeof window !== "undefined";

function readTestOverrides() {
  if (!hasWindow()) return {};
  try {
    const raw = window.localStorage.getItem(TEST_PROFILE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeTestOverrides(overrides) {
  if (!hasWindow()) return;
  try {
    window.localStorage.setItem(
      TEST_PROFILE_STORAGE_KEY,
      JSON.stringify(overrides),
    );
  } catch {
    // Ignore storage failures in restricted browsing modes.
  }
}

function usernameFromOverrides(overrides) {
  return typeof overrides.username === "string" && overrides.username.trim()
    ? overrides.username.trim()
    : TEST_ACCOUNT.username;
}

function displayNameFromOverrides(overrides, username) {
  if (typeof overrides.display_name === "string") {
    return overrides.display_name.trim() || username;
  }
  return TEST_USER.user_metadata.display_name;
}

function buildTestUser() {
  const overrides = readTestOverrides();
  const username = usernameFromOverrides(overrides);
  const displayName = displayNameFromOverrides(overrides, username);
  return {
    ...TEST_USER,
    email: `${username}@test.local`,
    user_metadata: {
      ...TEST_USER.user_metadata,
      username,
      full_name: displayName,
      display_name: displayName,
    },
  };
}

export function readTestAccount() {
  const overrides = readTestOverrides();
  const username = usernameFromOverrides(overrides);
  const password =
    typeof overrides.password === "string" && overrides.password
      ? overrides.password
      : TEST_ACCOUNT.password;
  return { username, password };
}

export function isTestCredentials(identifier, password) {
  const account = readTestAccount();
  return (
    String(identifier ?? "").trim().toLowerCase() ===
      account.username.toLowerCase() &&
    String(password ?? "") === account.password
  );
}

export function writeTestUser() {
  if (!hasWindow()) return null;
  try {
    window.localStorage.setItem(TEST_USER_STORAGE_KEY, "1");
  } catch {
    // Ignore storage failures in restricted browsing modes.
  }
  return buildTestUser();
}

export function readTestUser() {
  if (!hasWindow()) return null;
  try {
    return window.localStorage.getItem(TEST_USER_STORAGE_KEY) === "1"
      ? buildTestUser()
      : null;
  } catch {
    return null;
  }
}

export function clearTestUser() {
  if (!hasWindow()) return;
  try {
    window.localStorage.removeItem(TEST_USER_STORAGE_KEY);
  } catch {
    // Ignore storage failures in restricted browsing modes.
  }
}

export function updateTestProfile({ username, display_name } = {}) {
  const next = { ...readTestOverrides() };
  if (username !== undefined) next.username = String(username).trim();
  if (display_name !== undefined) {
    next.display_name = String(display_name).trim();
  }
  writeTestOverrides(next);
  return buildTestUser();
}

export function updateTestPassword(password) {
  const next = {
    ...readTestOverrides(),
    password: String(password ?? ""),
  };
  writeTestOverrides(next);
  return readTestAccount();
}
