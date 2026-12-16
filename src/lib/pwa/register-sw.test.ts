import { describe, expect, it } from "vitest";
import { isPreviewHost, shouldRegisterServiceWorker } from "./register-sw";

const live = { prod: true, inIframe: false, hostname: "lumenadaily.com", search: "" };

describe("offline worker registration", () => {
  it("registers on the published site and its custom domains", () => {
    expect(shouldRegisterServiceWorker(live)).toBe(true);
    expect(shouldRegisterServiceWorker({ ...live, hostname: "www.lumenadaily.com" })).toBe(true);
    expect(shouldRegisterServiceWorker({ ...live, hostname: "lumenadaily.lovable.app" })).toBe(true);
  });

  it("never registers in development or inside the editor frame", () => {
    expect(shouldRegisterServiceWorker({ ...live, prod: false })).toBe(false);
    expect(shouldRegisterServiceWorker({ ...live, inIframe: true })).toBe(false);
  });

  it("never registers on preview hosts", () => {
    for (const hostname of [
      "id-preview--6c2de52e-945e-4548-b717-7a47489f78e3.lovable.app",
      "ID-Preview-2--6c2de52e.lovable.app",
      "preview--lumenadaily.lovable.app",
      "project--6c2de52e-945e-4548-b717-7a47489f78e3-dev.lovable.app",
      "abc.lovableproject.com",
      "lovableproject-dev.com",
      "x.beta.lovable.dev",
    ]) {
      expect(isPreviewHost(hostname)).toBe(true);
      expect(shouldRegisterServiceWorker({ ...live, hostname })).toBe(false);
    }
  });

  it("keeps a preview-looking label on another domain eligible", () => {
    expect(isPreviewHost("preview-v2--shop.example.com")).toBe(false);
  });

  it("honours the ?sw=off kill switch", () => {
    expect(shouldRegisterServiceWorker({ ...live, search: "?sw=off" })).toBe(false);
  });
});
