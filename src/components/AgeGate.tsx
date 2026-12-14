import Link from "next/link";
import { confirmAgeGate } from "@/lib/actions/age-gate";
import { SITE_NAME, MINIMUM_AGE } from "@/lib/constants";

export default function AgeGate({ redirectTo = "/" }: { redirectTo?: string }) {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-[#0c090a] px-4 py-12 text-[#f8f0e7]">
      <section className="w-full max-w-md border border-[#705946] bg-[#151113] p-7 text-center sm:p-10">
        <p className="font-serif text-3xl tracking-[0.16em] text-[#e6c18a]">{SITE_NAME.toUpperCase()}</p>
        <h1 className="mt-8 font-serif text-2xl">Adults only</h1>
        <p className="mt-4 text-sm leading-7 text-[#d6c3b3]">This site is intended for adults. You must be at least {MINIMUM_AGE} years old and meet the minimum age required in your jurisdiction.</p>
        <form action={confirmAgeGate} className="mt-8 flex flex-col gap-3">
          <input type="hidden" name="redirectTo" value={redirectTo} />
          <button type="submit" className="bg-[#dfb981] px-6 py-3 text-sm font-semibold text-[#20160e] hover:bg-[#f0d3a3]">I am {MINIMUM_AGE} or older — Enter</button>
          <a href="https://www.google.com" className="border border-[#705946] px-6 py-3 text-sm text-[#f8f0e7] hover:border-[#dfb981]">Exit</a>
        </form>
        <div className="mt-7 flex flex-wrap justify-center gap-x-4 gap-y-2 text-xs text-[#d6c3b3]">
          <Link href="/privacy" className="underline">Privacy</Link>
          <Link href="/terms" className="underline">Terms</Link>
          <Link href="/contact" className="underline">Contact</Link>
        </div>
      </section>
    </div>
  );
}
