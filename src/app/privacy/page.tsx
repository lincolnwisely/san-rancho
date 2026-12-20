import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy",
  description: "How San Rancho handles your information.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl flex-1 px-6 py-16">
      <h1 className="mb-8 text-lg tracking-wide uppercase">Privacy</h1>
      <div className="flex flex-col gap-8 text-sm leading-relaxed text-foreground/70">
        <section className="flex flex-col gap-2">
          <h2 className="text-xs tracking-wide text-foreground uppercase">
            Your order
          </h2>
          <p>
            To get your order to you, we need your name, email, shipping address and phone number. Payment is handled securely by our payment processor; we never see your full card number. We also note how you found us, like the link that brought you here. There are no accounts to create.</p>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-xs tracking-wide text-foreground uppercase">
            How we use it
          </h2>
          <p>
            To take payment, make and ship your order, email you about it, and
            keep a record of it. Knowing how people find us helps us decide
            where to show up. We don&apos;t sell your information or use it for
            marketing.
          </p>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-xs tracking-wide text-foreground uppercase">
            Who we share it with
          </h2>
          <p>
            Only the service providers that run this shop, and only what each
            one needs: our payment processor, the partners who print and ship
            your order, and the services that host this site and store our
            order records.
          </p>
          <p>
            We also use Google Analytics, which uses cookies to collect
            information about how visitors use this site, such as pages viewed,
            device and approximate location. You can opt out with
            Google&apos;s{" "}
            <a
              href="https://tools.google.com/dlpage/gaoptout"
              className="text-foreground underline"
            >
              opt-out browser add-on
            </a>
            .
          </p>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-xs tracking-wide text-foreground uppercase">
            Contact
          </h2>
          <p>
            Questions? Email{" "}
            <a
              href="mailto:sup@sanrancho.com"
              className="text-foreground underline"
            >
              sup@sanrancho.com
            </a>
            .
          </p>
        </section>
      </div>
    </main>
  );
}
