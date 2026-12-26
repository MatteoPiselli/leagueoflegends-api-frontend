import { getServerEnv } from "@/lib/env";

const TOKEN = "t".repeat(32);
const original = { ...process.env };

afterEach(() => {
  process.env = { ...original };
});

function setEnv(values: Record<string, string | undefined>) {
  process.env = { ...original, ...values };
}

describe("getServerEnv", () => {
  it("returns the backend origin without path or trailing slash", () => {
    setEnv({ BACKEND_URL: "https://api.example.test/", INTERNAL_API_TOKEN: TOKEN });

    expect(getServerEnv()).toEqual({ backendOrigin: "https://api.example.test", internalApiToken: TOKEN });
  });

  it.each(["http://localhost:3000", "http://127.0.0.1:3000"])("accepts plain http for a local backend (%s)", (value) => {
    setEnv({ BACKEND_URL: value, INTERNAL_API_TOKEN: TOKEN });

    expect(getServerEnv().backendOrigin).toBe(value);
  });

  it.each([undefined, "", "not a url", "ftp://api.example.test", "http://api.example.test"])("refuses BACKEND_URL=%p", (value) => {
    setEnv({ BACKEND_URL: value, INTERNAL_API_TOKEN: TOKEN });

    expect(() => getServerEnv()).toThrow(/BACKEND_URL/);
  });

  it.each([undefined, "", "too-short"])("refuses INTERNAL_API_TOKEN=%p without echoing it", (value) => {
    setEnv({ BACKEND_URL: "http://localhost:3000", INTERNAL_API_TOKEN: value });

    expect(() => getServerEnv()).toThrow(/INTERNAL_API_TOKEN/);
    if (value) expect(() => getServerEnv()).not.toThrow(new RegExp(value));
  });
});
