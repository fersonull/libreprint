"use client";

import { HowToGuide } from "@/features/how-to";
import { ForShop } from "../../shop";

export default function Page() {
  return <ForShop>{() => <HowToGuide />}</ForShop>;
}
