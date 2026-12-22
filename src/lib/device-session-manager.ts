export interface CurrentDevice {
  deviceName: string;
  browser: string;
  deviceType: "desktop" | "mobile" | "tablet";
}

export function detectCurrentDevice(): CurrentDevice {
  if (typeof window === "undefined") {
    return {
      deviceName: "Unknown Device",
      browser: "Web Browser",
      deviceType: "desktop",
    };
  }

  const ua = navigator.userAgent || "";
  const platform = navigator.platform || "";

  let os = "Computer";
  let deviceType: "desktop" | "mobile" | "tablet" = "desktop";

  if (/Mac/i.test(platform) || /Macintosh/i.test(ua)) {
    os = "Mac";
    deviceType = "desktop";
  } else if (/iPhone/i.test(ua)) {
    os = "iPhone (iOS)";
    deviceType = "mobile";
  } else if (/iPad/i.test(ua)) {
    os = "iPad (iPadOS)";
    deviceType = "tablet";
  } else if (/Android/i.test(ua)) {
    os = /Mobile/i.test(ua) ? "Android Phone" : "Android Tablet";
    deviceType = /Mobile/i.test(ua) ? "mobile" : "tablet";
  } else if (/Win/i.test(platform) || /Windows/i.test(ua)) {
    os = "Windows PC";
    deviceType = "desktop";
  } else if (/Linux/i.test(platform) || /Linux/i.test(ua)) {
    os = "Linux computer";
    deviceType = "desktop";
  }

  // Detect Browser
  let browser = "Web Browser";
  if (/Chrome/i.test(ua) && !/Edg/i.test(ua)) {
    browser = "Google Chrome";
  } else if (/Safari/i.test(ua) && !/Chrome/i.test(ua)) {
    browser = "Apple Safari";
  } else if (/Firefox/i.test(ua)) {
    browser = "Mozilla Firefox";
  } else if (/Edg/i.test(ua)) {
    browser = "Microsoft Edge";
  }

  return {
    deviceName: os,
    browser,
    deviceType,

  };
}
