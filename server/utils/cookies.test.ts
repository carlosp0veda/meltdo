import { readCookie } from "./cookies.ts";

describe("readCookie", () => {
  it("returns undefined without a Cookie header", () => {
    expect(readCookie(undefined, "sid")).toBeUndefined();
    expect(readCookie("", "sid")).toBeUndefined();
  });

  it("finds the cookie among others, ignoring whitespace", () => {
    expect(readCookie("theme=dark;  sid=abc123 ; lang=es", "sid")).toBe("abc123");
  });

  it("matches the whole name, not a prefix or suffix", () => {
    expect(readCookie("xsid=wrong; sidx=wrong", "sid")).toBeUndefined();
    expect(readCookie("xsid=wrong; sid=right", "sid")).toBe("right");
  });

  it("keeps '=' inside the value", () => {
    expect(readCookie("sid=a=b==", "sid")).toBe("a=b==");
  });

  it("decodes percent-encoded values", () => {
    expect(readCookie("sid=a%20b%3Bc", "sid")).toBe("a b;c");
  });

  it("returns undefined for a malformed encoding instead of throwing", () => {
    expect(readCookie("sid=%E0%A4%A", "sid")).toBeUndefined();
  });

  it("skips parts without '='", () => {
    expect(readCookie("garbage; sid=ok", "sid")).toBe("ok");
  });

  it("returns the first match when the name repeats", () => {
    expect(readCookie("sid=first; sid=second", "sid")).toBe("first");
  });
});
