import type { DetailedHTMLProps, HTMLAttributes } from "react";

type StripeBuyButtonProps = DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & {
  "buy-button-id": string;
  "publishable-key": string;
  class?: string;
};

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "stripe-buy-button": StripeBuyButtonProps;
    }
  }
}
