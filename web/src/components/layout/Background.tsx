import Image from "next/image";
import backgroundImage from "@/assets/background-dark.png";
import { GrainEffect } from "@/components/ui/effects/grain-effect";

export function Background() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none fixed inset-0 -z-10 overflow-hidden bg-background"
    >
      <Image
        src={backgroundImage}
        alt=""
        fill
        preload
        placeholder="blur"
        className="object-cover object-center opacity-100"
      />
      <GrainEffect
        className="z-1"
        opacity={0.3}
        stone={0.4}
        blendMode="soft-light"
      />
    </div>
  );
}
