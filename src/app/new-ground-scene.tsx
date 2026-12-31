"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { groundPitchPosition, groundStandPosition, GROUND_SIDES } from "@/lib/new-stadium-layout";
import type { NewGroundLayout } from "@/lib/new-stadium-layout";
import { getStandDesign } from "@/lib/stadium-designs";
import type { StandDesigns, StandSide } from "@/lib/stadium-designs";
import type { Club, StandSeatColors, StandTiers, StandRoofs } from "@/lib/game";
import { getNewGroundMainStand } from "@/lib/new-stadium-main-stand";
import { ClubCrestArt } from "./club-crest";
import { loadEntranceSign } from "./stadium-entrance-sign";

type Props = {
  club: Club; stadiumName: string; layout: NewGroundLayout; designs: StandDesigns; tiers: StandTiers; seats: StandSeatColors; roofs: StandRoofs;
  placingPitch: boolean; selected: StandSide | null; onUnavailable: () => void;
  onPitch: (position: ReturnType<typeof groundPitchPosition>) => void;
  onStand: (side: StandSide) => void;
};

export default function NewGroundScene(props: Props) {
  const host = useRef<HTMLDivElement>(null);
  const crestSource = useRef<HTMLSpanElement>(null);
  const [unavailable, setUnavailable] = useState(false);
  const latest = useRef(props);
  latest.current = props;
  const sceneRef = useRef<{ scene: THREE.Scene; model: THREE.Group; render: () => void } | null>(null);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false }); }
    catch { setUnavailable(true); latest.current.onUnavailable(); return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(renderer.domElement);
    const contextLost = (event: Event) => { event.preventDefault(); latest.current.onUnavailable(); };
    renderer.domElement.addEventListener("webglcontextlost", contextLost);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#a9c8d5");
    const camera = new THREE.PerspectiveCamera(39, 1, 1, 1200);
    camera.position.set(190, 175, 205);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0, 0);
    controls.enableDamping = false;
    controls.maxPolarAngle = Math.PI / 2.2;
    controls.minDistance = 85; controls.maxDistance = 520;
    controls.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
    scene.add(new THREE.HemisphereLight("#e9f5ff", "#718264", 2));
    const sun = new THREE.DirectionalLight("#fff0d2", 2.2);
    sun.position.set(100, 190, 90); scene.add(sun);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(430, 340), new THREE.MeshStandardMaterial({ color: "#71865a", roughness: 1 }));
    ground.rotation.x = -Math.PI / 2; scene.add(ground);
    const grid = new THREE.GridHelper(330, 33, "#a4ad78", "#87996c");
    grid.position.y = .04; scene.add(grid);
    const border = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-125, .15, -95), new THREE.Vector3(125, .15, -95),
      new THREE.Vector3(125, .15, 95), new THREE.Vector3(-125, .15, 95)
    ]), new THREE.LineBasicMaterial({ color: "#e3d5a1" }));
    scene.add(border);
    const model = new THREE.Group(); scene.add(model);
    const render = () => renderer.render(scene, camera);
    sceneRef.current = { scene, model, render };
    controls.addEventListener("change", render);
    const ray = new THREE.Raycaster(), pointer = new THREE.Vector2();
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    let down: { x: number; y: number; pitch: boolean } | null = null;
    const locate = (event: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1);
      ray.setFromCamera(pointer, camera);
    };
    const onDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      locate(event);
      const hit = ray.intersectObjects(model.children, true).find(item => item.object.userData.side || item.object.userData.pitch);
      const pitch = Boolean(hit?.object.userData.pitch);
      down = { x: event.clientX, y: event.clientY, pitch };
      if (latest.current.placingPitch) {
        controls.enabled = false;
        renderer.domElement.setPointerCapture(event.pointerId);
      }
    };
    const onUp = (event: PointerEvent) => {
      if (!down) return;
      const start = down; down = null; controls.enabled = true;
      locate(event);
      if (latest.current.placingPitch) {
        const point = new THREE.Vector3();
        if (ray.ray.intersectPlane(plane, point)) latest.current.onPitch(groundPitchPosition(point.x, point.z));
      } else if (Math.hypot(event.clientX - start.x, event.clientY - start.y) < 7) {
        const hit = ray.intersectObjects(model.children, true).find(item => item.object.userData.side);
        if (hit) latest.current.onStand(hit.object.userData.side as StandSide);
      }
    };
    const cancel = () => { down = null; controls.enabled = true; };
    renderer.domElement.addEventListener("pointerdown", onDown, true);
    renderer.domElement.addEventListener("pointerup", onUp);
    renderer.domElement.addEventListener("pointercancel", cancel);
    const resize = () => {
      const width = el.clientWidth, height = el.clientHeight;
      if (!width || !height) return;
      camera.aspect = width / height; camera.updateProjectionMatrix(); renderer.setSize(width, height); render();
    };
    const observer = new ResizeObserver(resize); observer.observe(el); resize();
    render();
    return () => {
      renderer.domElement.removeEventListener("webglcontextlost", contextLost);
      observer.disconnect(); controls.removeEventListener("change", render); controls.dispose();
      renderer.domElement.removeEventListener("pointerdown", onDown, true);
      renderer.domElement.removeEventListener("pointerup", onUp);
      renderer.domElement.removeEventListener("pointercancel", cancel);
      disposeGroup(scene); renderer.dispose(); renderer.domElement.remove(); sceneRef.current = null;
    };
  }, []);
  useEffect(() => {
    const model = sceneRef.current?.model;
    if (!model) return;
    disposeGroup(model); model.clear();
    const { layout, designs, tiers, seats, selected } = props;
    if (!layout.pitch) { sceneRef.current?.render(); return; }
    const { x, z } = layout.pitch;
    const box = (w: number, h: number, d: number, px: number, py: number, pz: number, color: string, tag?: StandSide | "pitch") => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: .85 }));
      mesh.position.set(px + x, py, pz + z);
      if (tag === "pitch") mesh.userData.pitch = true;
      else if (tag) mesh.userData.side = tag;
      model.add(mesh);
      return mesh;
    };
    box(116, .24, 78, 0, .18, 0, "#a6a899");
    box(105, .24, 68, 0, .35, 0, "#37834a", "pitch");
    for (let i = 0; i < 10; i += 2) box(10.5, .015, 67.5, -47.25 + i * 10.5, .48, 0, "#408d50", "pitch");
    const line = (w: number, d: number, px: number, pz: number) => box(w, .025, d, px, .51, pz, "#e1e7d3", "pitch");
    line(105, .22, 0, -34); line(105, .22, 0, 34); line(.22, 68, -52.5, 0); line(.22, 68, 52.5, 0); line(.22, 68, 0, 0);
    for (const end of [-1, 1]) {
      for (const [depth, width] of [[16.5, 40.32], [5.5, 18.32]]) {
        const inner = end * (52.5 - depth);
        line(.22, width, inner, 0);
        line(depth, .22, end * (52.5 - depth / 2), -width / 2);
        line(depth, .22, end * (52.5 - depth / 2), width / 2);
      }
    }
    const circle = new THREE.Mesh(new THREE.RingGeometry(9.05, 9.27, 48), new THREE.MeshBasicMaterial({ color: "#e1e7d3", side: THREE.DoubleSide }));
    circle.rotation.x = -Math.PI / 2; circle.position.set(x, .53, z); circle.userData.pitch = true; model.add(circle);
    const mainStand = getNewGroundMainStand(layout, tiers);
    let stopSignLoad: (() => void) | undefined;
    for (const side of GROUND_SIDES) {
      if (!layout.stands[side]) continue;
      const p = groundStandPosition(side, 15 + (tiers[side] - 1) * 7);
      const horizontal = side === "north" || side === "south";
      const sign = side === "north" || side === "west" ? -1 : 1;
      const depth = horizontal ? p.depth : p.width;
      const span = horizontal ? p.width : p.depth;
      const profile = getStandDesign(designs[side]).profile;
      box(p.width, .65, p.depth, p.x, .3, p.z, selected === side ? "#d5b85b" : "#77776c", side);
      const rows = 9 * tiers[side];
      const seatsPerRow = Math.floor((span - 3) / .65);
      const seatBacks = new THREE.InstancedMesh(
        new THREE.BoxGeometry(horizontal ? .48 : .13, .38, horizontal ? .13 : .48),
        new THREE.MeshStandardMaterial({ color: seats[side], roughness: .72 }),
        rows * seatsPerRow
      );
      const transform = new THREE.Object3D();
      for (let row = 0; row < rows; row++) {
        const distance = (row + .5) * depth / rows;
        const px = horizontal ? 0 : sign * (59 + distance);
        const pz = horizontal ? sign * (40 + distance) : 0;
        const height = .6 + row * .48;
        box(horizontal ? span : depth / rows, height, horizontal ? depth / rows : span, px, height / 2, pz, "#858578", side);
        box(horizontal ? span - 2 : depth / rows * .72, .18, horizontal ? depth / rows * .72 : span - 2, px, height + .1, pz, seats[side], side);
        for (let seat = 0; seat < seatsPerRow; seat++) {
          const along = (seat - (seatsPerRow - 1) / 2) * .65;
          transform.position.set(x + (horizontal ? along : px + sign * .22), height + .36, z + (horizontal ? pz + sign * .22 : along));
          transform.updateMatrix();
          seatBacks.setMatrixAt(row * seatsPerRow + seat, transform.matrix);
        }
      }
      seatBacks.userData.side = side;
      model.add(seatBacks);
      if (side === mainStand) {
        const signHeight = Math.min(2.1, (.6 + (rows - 1) * .48) * .46);
        const signWidth = signHeight * 128 / 136;
        const wallHeight = .6 + (rows - 1) * .48;
        const signY = Math.min(wallHeight - signHeight / 2 - .15, Math.max(2, wallHeight * .65));
        const radius = horizontal ? 40 + depth : 59 + depth;
        box(horizontal ? signWidth * .76 : .22, signHeight * .83, horizontal ? .22 : signWidth * .76,
          horizontal ? 0 : sign * radius, signY, horizontal ? sign * radius : 0, "#172722", side);
        const panel = new THREE.Mesh(new THREE.PlaneGeometry(signWidth, signHeight), new THREE.MeshBasicMaterial({ color: "#172722", toneMapped: false }));
        panel.position.set(x + (horizontal ? 0 : sign * (radius + .13)), signY, z + (horizontal ? sign * (radius + .13) : 0));
        panel.rotation.y = side === "north" ? Math.PI : side === "south" ? 0 : side === "west" ? -Math.PI / 2 : Math.PI / 2;
        panel.userData.side = side;
        model.add(panel);
        const svg = crestSource.current?.querySelector("svg");
        if (svg) stopSignLoad = loadEntranceSign(svg, texture => {
          (panel.material as THREE.Material).dispose();
          panel.material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, alphaTest: 0.08, toneMapped: false });
          sceneRef.current?.render();
        });
      }
      const roofHeight = .6 + rows * .48 + 3.6;
      if (props.roofs[side] !== "Open sky" && profile !== "open-bank") {
        box(horizontal ? span + 1 : depth + 1, .38, horizontal ? depth + 1 : span + 1, p.x, roofHeight, p.z, "#607277", side);
        for (let i = -2; i <= 2; i++) {
          const px = horizontal ? i * span / 5 : sign * (59 + depth - .7);
          const pz = horizontal ? sign * (40 + depth - .7) : i * span / 5;
          box(.38, roofHeight, .38, px, roofHeight / 2, pz, "#525e61", side);
        }
      }
    }
    sceneRef.current?.render();
    return () => stopSignLoad?.();
  }, [props.club, props.stadiumName, props.layout, props.designs, props.tiers, props.seats, props.roofs, props.selected]);
  return <div className="new-ground-webgl" ref={host} role="img" aria-label="Interactive 3D empty stadium site. Use the controls beside the view to place the pitch and stands.">
    <span className="stadium-crest-texture-source" ref={crestSource} aria-hidden="true"><ClubCrestArt club={props.club} /></span>
    {unavailable && <div className="new-ground-loading">3D preview is unavailable on this device. You can still place the pitch and stands using the controls below.</div>}
  </div>;
}

function disposeGroup(root: THREE.Object3D) {
  root.traverse(object => {
    if (!(object instanceof THREE.Mesh) && !(object instanceof THREE.Line)) return;
    object.geometry.dispose();
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    materials.forEach(material => {
      if (material instanceof THREE.MeshBasicMaterial || material instanceof THREE.MeshStandardMaterial) material.map?.dispose();
      material.dispose();
    });
  });
}
