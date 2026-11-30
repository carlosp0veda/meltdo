// Renders app/icon.svg into the raster icons browsers and iOS still ask for:
//   app/favicon.ico   16px and 32px PNGs in an ICO container (transparent background)
//   app/apple-icon.png  180px on white (iOS fills transparency with black)
// Run after changing app/icon.svg: npm run icons
import { readFile, writeFile } from "node:fs/promises";
// ".js" because plain Node (not Next's bundler) resolves this import.
import { ImageResponse } from "next/og.js";
import { createElement } from "react";

const svg = await readFile("app/icon.svg", "utf8");
const svgDataUri = `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;

async function renderPng(size: number, { background, padding }: { background?: string; padding: number }) {
  const inner = size - padding * 2;
  const element = createElement(
    "div",
    {
      style: {
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: background ?? "transparent",
      },
    },
    createElement("img", { src: svgDataUri, width: inner, height: inner }),
  );
  const response = new ImageResponse(element, { width: size, height: size });
  return Buffer.from(await response.arrayBuffer());
}

/** ICO container holding PNG images (supported by every current browser). */
function toIco(images: { size: number; png: Buffer }[]): Buffer {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(images.length, 4);

  let offset = 6 + 16 * images.length;
  const entries = images.map(({ size, png }) => {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size >= 256 ? 0 : size, 0); // width
    entry.writeUInt8(size >= 256 ? 0 : size, 1); // height
    entry.writeUInt8(0, 2); // palette colors
    entry.writeUInt8(0, 3); // reserved
    entry.writeUInt16LE(1, 4); // color planes
    entry.writeUInt16LE(32, 6); // bits per pixel
    entry.writeUInt32LE(png.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += png.length;
    return entry;
  });

  return Buffer.concat([header, ...entries, ...images.map((image) => image.png)]);
}

const favicon = toIco(
  await Promise.all(
    [16, 32].map(async (size) => ({ size, png: await renderPng(size, { padding: 0 }) })),
  ),
);
await writeFile("app/favicon.ico", favicon);

const appleIcon = await renderPng(180, { background: "#ffffff", padding: 36 });
await writeFile("app/apple-icon.png", appleIcon);

console.log(`app/favicon.ico (${favicon.length} bytes), app/apple-icon.png (${appleIcon.length} bytes)`);
