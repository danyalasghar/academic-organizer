declare module "*.svg?react" {
  import type { ComponentProps, FC } from "react";
  const SvgComponent: FC<ComponentProps<"svg">>;
  export default SvgComponent;
}
