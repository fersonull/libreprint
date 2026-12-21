import type { Ref } from "react";
import qrcode from "qrcode-generator";
import { LibrePrintLogo } from "@/shared/components/logo";
import { fullUrl, shortUrl, type PosterInfo } from "./info";

/** A4 at 96 dpi. */
export const POSTER = { width: 794, height: 1123 };

const STEPS = [
  ["I-scan ang A o B", "Buksan ang camera at itapat sa code.", "Scan A or B with your camera."],
  ["I-upload ang file mo", "PDF, Office docs, larawan at iba pa. Hanggang 50 MB bawat isa, 100 MB lahat.", "PDF, Office docs, images & more. Up to 50 MB each, 100 MB total."],
  ["Itago ang ticket mo", "May code kang makukuha. I-screenshot ito.", "You get a code. Take a screenshot."],
  ["Kunin ang print", "Kapag ready na, ipakita ang code sa counter.", "When it is ready, show your code at the counter."],
];

/** Which way in a sheet with a single code is for. */
export type Only = "lan" | "online";

type Way = { id: Only; title: string; english: string; body: string; bodyEnglish: string; url: string; href: string; wifi?: [string, string][] };

/** White around the code whatever is behind it: scanners need the margin. */
function Qr({ text, size = "size-[212px]" }: { text: string; size?: string }) {
  const code = qrcode(0, "Q");
  code.addData(text);
  code.make();
  return <div className={`${size} rounded-[14px] bg-white p-3 [&_svg]:size-full`} dangerouslySetInnerHTML={{ __html: code.createSvgTag({ cellSize: 4, margin: 0, scalable: true }) }} />;
}

/** A long one gets smaller type, or the page runs out of room. */
function WifiLines({ wifi }: { wifi: [string, string][] }) {
  return wifi.map(([label, value]) => (
    <p key={label} className="flex w-full items-end gap-1.5 text-left text-[14px] font-semibold">
      {label}:<span className={`min-h-[26px] flex-1 border-b-2 border-[#101012] text-center font-bold break-all ${value.length > 18 ? "text-[12px] leading-[15px]" : "text-[17px] leading-[26px]"}`}>{value}</span>
    </p>
  ));
}

/** One code as large as the page allows, for a counter, a door or a window. */
function QrSheet({ way }: { way: Way }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-[24px] bg-[#f2f2f3] px-10 py-8 text-center">
      <div>
        <p className="text-[30px] leading-tight font-bold tracking-[-0.02em]">{way.title}</p>
        <p className="text-[16px] font-semibold">{way.body}</p>
        <p className="text-[13px] text-[#5c5c64]">{way.bodyEnglish}</p>
      </div>
      <Qr text={way.href} size="size-[420px]" />
      <p className="text-[13px] text-[#5c5c64]">o i-type sa browser · or type it in</p>
      <p className="w-full rounded-[12px] bg-white px-3 py-3 text-[20px] leading-snug font-bold break-all">{shortUrl(way.url)}</p>
      {way.wifi && (
        <div className="flex w-full max-w-md flex-col gap-2">
          <WifiLines wifi={way.wifi} />
        </div>
      )}
    </div>
  );
}

function WayCard({ letter, way }: { letter: string; way: Way }) {
  return (
    <div className="flex flex-1 flex-col items-center gap-2 rounded-[18px] bg-[#f2f2f3] px-5 py-5 text-center">
      <span className="rounded-full bg-[#101012] px-4 py-0.5 text-[13px] font-bold text-white">{letter}</span>
      <div>
        <p className="text-[26px] leading-tight font-bold tracking-[-0.02em]">{way.title}</p>
        <p className="text-[14px] text-[#5c5c64]">{way.english}</p>
      </div>
      <div>
        <p className="text-[14px] leading-snug font-semibold">{way.body}</p>
        <p className="text-[12px] leading-snug text-[#5c5c64]">{way.bodyEnglish}</p>
      </div>
      <Qr text={way.href} />
      <p className="text-[12px] text-[#5c5c64]">o i-type sa browser · or type it in</p>
      <p className="flex min-h-[52px] w-full items-center justify-center rounded-[12px] bg-white px-2 py-1.5 text-[14px] leading-snug font-bold break-all">{shortUrl(way.url)}</p>
      {way.wifi && <WifiLines wifi={way.wifi} />}
    </div>
  );
}

/**
 * The wall poster. Fixed light-paper colours (never the site theme), so it prints the same from a dark screen.
 * A way in with no address is left off. With `only`, the page is that one way's code, without the steps.
 */
export function PosterTemplate({ ref, info, only }: { ref: Ref<HTMLDivElement>; info: PosterInfo; only?: Only }) {
  const ways: Way[] = [];
  if (info.lanUrl.trim()) {
    ways.push({
      id: "lan",
      title: "Nasa shop ka?",
      english: "In the shop",
      body: "Kumonekta muna sa Wi-Fi ng shop. Hindi kailangan ng mobile data.",
      bodyEnglish: "Connect to the shop Wi-Fi first. No mobile data needed.",
      url: info.lanUrl,
      href: fullUrl(info.lanUrl, "http"),
      wifi: [["Wi-Fi", info.wifiName], ["Password", info.wifiPassword]],
    });
  }
  if (info.onlineUrl.trim()) {
    ways.push({
      id: "online",
      title: "Nasa malayo?",
      english: "Anywhere else",
      body: "Gamitin ang mobile data o kahit anong internet. Mag-send bago pumunta.",
      bodyEnglish: "Use any internet. Send before you arrive.",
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
        <p className="mt-1 text-[19px] font-semibold">Walang app, walang account.</p>
        <p className="text-[15px] text-[#5c5c64]">Print from your phone. No app, no account.</p>
      </div>

      {only ? (
        ways.filter((way) => way.id === only).map((way) => <QrSheet key={way.id} way={way} />)
      ) : (
        <>
          {/* One way alone keeps the width of one of two. */}
          <div className={`flex items-stretch justify-center gap-4 ${ways.length === 1 ? "mx-auto w-1/2" : ""}`}>
            {ways.map((way, i) => (
              <WayCard key={way.title} letter={"AB"[i]} way={way} />
            ))}
          </div>

          <ol className="grid grid-cols-2 gap-x-5 gap-y-4">
            {STEPS.map(([title, body, english], i) => (
              <li key={title} className="flex gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#ffbe1a] text-[17px] font-bold">{i + 1}</span>
                <span>
                  <strong className="block text-[17px] leading-tight font-bold">{title}</strong>
                  <span className="block text-[13px] leading-snug font-medium">{body}</span>
                  <span className="block text-[11.5px] leading-snug text-[#5c5c64]">{english}</span>
                </span>
              </li>
            ))}
          </ol>
        </>
      )}

      <div className="rounded-full bg-[#101012] px-5 py-2.5 text-center text-white">
        <p className="text-[15px] font-bold">Kailangan ng tulong? Magtanong sa counter.</p>
        <p className="text-[12px] text-[#b9b9bf]">Need help? Just ask at the counter.</p>
      </div>
    </div>
  );
}
