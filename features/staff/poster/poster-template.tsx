import type { Ref } from "react";
import qrcode from "qrcode-generator";
import { LibrePrintLogo } from "@/shared/components/logo";
import { fullUrl, shortUrl, type PosterInfo } from "./info";

/** A4 at 96 dpi. */
export const POSTER = { width: 794, height: 1123 };

const STEPS = [
  ["I-scan", "Scan"],
  ["I-upload", "Upload"],
  ["Itago ang code", "Save the code"],
  ["Kunin sa counter", "Pick up"],
];

type Way = { title: string; body: string; english: string; url: string; href: string; wifi?: [string, string][] };

/** White around the code whatever is behind it: scanners need the margin. */
function Qr({ text }: { text: string }) {
  const code = qrcode(0, "Q");
  code.addData(text);
  code.make();
  return <div className="size-[250px] rounded-[14px] bg-white p-3 [&_svg]:size-full" dangerouslySetInnerHTML={{ __html: code.createSvgTag({ cellSize: 4, margin: 0, scalable: true }) }} />;
}

function WayCard({ letter, way }: { letter: string; way: Way }) {
  return (
    <div className="flex flex-1 flex-col items-center gap-2 rounded-[18px] bg-[#f2f2f3] px-5 py-5 text-center">
      <span className="rounded-full bg-[#101012] px-4 py-0.5 text-[13px] font-bold text-white">{letter}</span>
      <div>
        <p className="text-[28px] leading-tight font-bold tracking-[-0.02em]">{way.title}</p>
        <p className="text-[15px] font-semibold">{way.body}</p>
        <p className="text-[12px] text-[#5c5c64]">{way.english}</p>
      </div>
      <Qr text={way.href} />
      <p className="flex min-h-[52px] w-full items-center justify-center rounded-[12px] bg-white px-2 py-1.5 text-[14px] leading-snug font-bold break-all">{shortUrl(way.url)}</p>
      {way.wifi?.map(([label, value]) => (
        <p key={label} className="flex w-full items-end gap-1.5 text-left text-[14px] font-semibold">
          {/* A long one gets smaller type, or the page runs out of room. */}
          {label}:<span className={`min-h-[26px] flex-1 border-b-2 border-[#101012] text-center font-bold break-all ${value.length > 18 ? "text-[12px] leading-[15px]" : "text-[17px] leading-[26px]"}`}>{value}</span>
        </p>
      ))}
    </div>
  );
}

/**
 * The wall poster. Fixed light-paper colours (never the site theme), so it prints the same from a dark screen.
 * A way in with no address is left off.
 */
export function PosterTemplate({ ref, info }: { ref: Ref<HTMLDivElement>; info: PosterInfo }) {
  const ways: Way[] = [];
  if (info.lanUrl.trim()) {
    ways.push({
      title: "Nasa shop ka?",
      body: "Kumonekta sa Wi-Fi ng shop.",
      english: "Connect to the shop Wi-Fi",
      url: info.lanUrl,
      href: fullUrl(info.lanUrl, "http"),
      wifi: [["Wi-Fi", info.wifiName], ["Password", info.wifiPassword]],
    });
  }
  if (info.onlineUrl.trim()) {
    ways.push({
      title: "Nasa malayo?",
      body: "Gamitin ang mobile data mo.",
      english: "Use your own internet",
      url: info.onlineUrl,
      href: fullUrl(info.onlineUrl, "https"),
    });
  }

  return (
    <div ref={ref} style={POSTER} className="flex flex-col justify-between bg-white px-10 py-8 font-sans text-[#101012]">
      <div className="flex flex-col items-center text-center">
        <div className="flex items-center gap-2.5">
          <LibrePrintLogo size={34} showText={false} variant="ink" />
          <span className={`font-semibold tracking-tight break-all ${info.shopName.length > 24 ? "text-[17px]" : "text-[24px]"}`}>{info.shopName}</span>
        </div>
        <p className="mt-2 text-[46px] leading-[1.1] font-bold tracking-[-0.03em]">
          Mag-print gamit ang <span className="bg-[linear-gradient(transparent_55%,#ffe299_55%,#ffe299_92%,transparent_92%)] px-[0.12em]">phone mo</span>
        </p>
        <p className="mt-2 text-[16px] font-semibold">
          Walang app, walang account <span className="font-normal text-[#5c5c64]">· Print from your phone</span>
        </p>
      </div>

      {/* One way alone keeps the width of one of two. */}
      <div className={`flex items-stretch justify-center gap-4 ${ways.length === 1 ? "mx-auto w-1/2" : ""}`}>
        {ways.map((way, i) => (
          <WayCard key={way.title} letter={"AB"[i]} way={way} />
        ))}
      </div>

      <div className="flex flex-col gap-4 text-center">
        <ol className="grid grid-cols-4 gap-3">
          {STEPS.map(([title, english], i) => (
            <li key={title} className="flex flex-col items-center gap-1.5">
              <span className="grid size-10 place-items-center rounded-full bg-[#ffbe1a] text-[18px] font-bold">{i + 1}</span>
              <span>
                <strong className="block text-[16px] leading-tight font-bold">{title}</strong>
                <span className="block text-[12px] text-[#5c5c64]">{english}</span>
              </span>
            </li>
          ))}
        </ol>
        <p className="text-[13px] text-[#5c5c64]">PDF, Word, JPG, PNG · 50 MB bawat file</p>
      </div>

      <p className="rounded-full bg-[#101012] px-5 py-3 text-center text-[15px] font-bold text-white">
        Tulong? Magtanong sa counter <span className="font-normal text-[#b9b9bf]">· Need help? Ask us</span>
      </p>
    </div>
  );
}
