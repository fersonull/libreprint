"use client";

import { HowToGuide } from "@/features/how-to";
import { ForShop } from "../shop";

export function HowToView() {
  return <ForShop>{() => <HowToGuide />}</ForShop>;
}
