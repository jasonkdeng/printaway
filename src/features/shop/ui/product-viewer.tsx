"use client";

import { Bounds, OrbitControls, useGLTF } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Suspense } from "react";

function ObjectMesh({ slug }: { slug: string }) {
  const { scene } = useGLTF(`/models/${slug}-${slug === "desk-tray" ? "r02" : "r01"}.glb`, false, false);
  return <>
    <color attach="background" args={["#0A0A0B"]} />
    <Bounds fit clip observe margin={1.22} maxDuration={0}>
      <primitive object={scene} />
    </Bounds>
  </>;
}

export default function ProductViewer({ slug }: { slug: string }) {
  return <div className="absolute inset-0">
    <Canvas frameloop="demand" dpr={[1, 1.5]} camera={{ position: [0.6, 0.55, 1], fov: 34 }}>
      <ambientLight intensity={1.2} />
      <directionalLight position={[-3, 5, 4]} intensity={2.4} />
      <directionalLight position={[3, 2, -3]} intensity={1.6} />
      <Suspense fallback={null}><ObjectMesh slug={slug} /></Suspense>
      <OrbitControls makeDefault enablePan={false} enableZoom={false} enableDamping={false} />
    </Canvas>
  </div>;
}
