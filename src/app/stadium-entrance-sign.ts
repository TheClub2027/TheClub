import * as THREE from "three";

/** Rasterize the directory crest with its native aspect ratio for a mounted facade emblem. */
export function loadEntranceSign(svg: SVGElement, onLoad: (texture: THREE.CanvasTexture) => void) {
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], { type: "image/svg+xml;charset=utf-8" }));
  const image = new Image();
  let active = true;
  image.onload = () => {
    if (!active) return;
    const canvas = document.createElement("canvas");
    canvas.width = 256; canvas.height = 272;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(image, 0, 0, 256, 272);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    onLoad(texture);
  };
  image.src = url;
  return () => { active = false; image.onload = null; image.onerror = null; URL.revokeObjectURL(url); };
}
