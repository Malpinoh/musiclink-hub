import { Link } from "react-router-dom";
import type { ElementType, ReactNode } from "react";
import { ArrowRight, BarChart3, CheckCircle2, ExternalLink, Link2, Music2, ShieldCheck, Smartphone, Target, Users, Radio, FileText } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import PageSEO from "@/components/PageSEO";
import { Button } from "@/components/ui/button";

const sections = [
  { id: "getting-started", label: "Getting started" },
  { id: "fanlinks", label: "Music fanlinks" },
  { id: "smart-redirect", label: "Smart Redirect" },
  { id: "pre-saves", label: "Pre-save campaigns" },
  { id: "artist-pages", label: "Artist and campaign pages" },
  { id: "analytics", label: "Analytics and tracking" },
  { id: "spotify", label: "Spotify connection" },
  { id: "privacy", label: "Privacy and consent" },
  { id: "best-practices", label: "Best practices" },
  { id: "troubleshooting", label: "Troubleshooting" },
];

const FeatureSection = ({ id, icon: Icon, title, children }: { id: string; icon: ElementType; title: string; children: ReactNode }) => (
  <section id={id} className="scroll-mt-24 border-b border-border/70 py-10 last:border-0">
    <div className="flex items-start gap-3 mb-4">
      <div className="w-10 h-10 shrink-0 rounded-xl bg-primary/10 text-primary flex items-center justify-center"><Icon className="w-5 h-5" /></div>
      <h2 className="font-display text-2xl font-bold">{title}</h2>
    </div>
    <div className="text-muted-foreground leading-7 space-y-4">{children}</div>
  </section>
);

const PlatformGuide = () => (
  <main className="min-h-screen bg-background">
    <PageSEO title="Platform Guide" description="Learn how to create music fanlinks, configure Smart Redirect, run pre-save campaigns and understand MDistro Link analytics." canonicalPath="/guide" keywords={["MDistro Link guide", "music fanlinks", "Smart Redirect", "pre-save campaigns", "music analytics"]} />
    <Header />
    <div className="pt-24 pb-16">
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="rounded-3xl border border-border bg-gradient-to-br from-primary/10 via-card to-accent/10 p-7 md:p-12 mb-10">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary mb-3">MDistro Link Help Centre</p>
          <h1 className="font-display text-4xl md:text-5xl font-bold leading-tight max-w-3xl">The complete guide to sharing and promoting your music</h1>
          <p className="text-muted-foreground text-lg mt-5 max-w-2xl">Learn the platform's main tools, how to set up your links and campaigns, and what the results can—and cannot—tell you.</p>
          <div className="flex flex-wrap gap-3 mt-7">
            <Button asChild variant="hero"><Link to="/dashboard">Open dashboard <ArrowRight className="w-4 h-4 ml-2" /></Link></Button>
            <Button asChild variant="outline"><Link to="/demo">View demo</Link></Button>
          </div>
        </div>

        <div className="grid lg:grid-cols-[250px_minmax(0,1fr)] gap-10 items-start">
          <aside className="lg:sticky lg:top-24 rounded-2xl border border-border bg-card/50 p-5">
            <h2 className="font-semibold mb-3">On this page</h2>
            <nav aria-label="Guide contents" className="space-y-2">
              {sections.map((item) => <a key={item.id} href={`#${item.id}`} className="block text-sm text-muted-foreground hover:text-primary transition-colors py-1">{item.label}</a>)}
            </nav>
          </aside>

          <article className="min-w-0">
            <FeatureSection id="getting-started" icon={CheckCircle2} title="Getting started">
              <p>MDistro Link is a music-link and campaign platform. It helps artists, managers, labels and music teams bring listening destinations together, share pre-save experiences and review engagement. It is not a music distributor and does not deliver releases to streaming services.</p>
              <ol className="list-decimal pl-5 space-y-2">
                <li>Create an account or sign in.</li>
                <li>Open your dashboard and choose the tool that matches your goal.</li>
                <li>Add the release, artist details and destination links. Review every URL before publishing.</li>
                <li>Publish, then share the public link in your bio, posts, messages, ads or QR materials.</li>
              </ol>
              <p>Some tools and integrations may depend on account permissions, connected services or administrator configuration.</p>
            </FeatureSection>

            <FeatureSection id="fanlinks" icon={Link2} title="Music fanlinks">
              <p>A fanlink gives listeners one landing page containing the available streaming destinations for a track or release. Add the correct artist name, title, artwork and destination URLs. Where metadata lookup is supported, a DSP URL, UPC or ISRC may help identify a release; always verify the returned details.</p>
              <ul className="list-disc pl-5 space-y-2">
                <li>Use a direct track destination when promoting one song, rather than an unrelated artist or album page.</li>
                <li>Check that each platform button opens the intended release.</li>
                <li>Use the public fanlink URL consistently across promotional materials.</li>
                <li>Use a QR code when you need a scannable version for posters, flyers or offline promotion, where the QR feature is available.</li>
              </ul>
              <p>Streaming services control their own catalogues, availability, app behaviour and destination pages.</p>
            </FeatureSection>

            <FeatureSection id="smart-redirect" icon={Smartphone} title="Smart Redirect">
              <p>Smart Redirect is designed to send a visitor toward a selected listening destination instead of requiring them to choose from a full list of platforms. A standard fanlink presents the available choices; a smart redirect can apply a configured destination and redirect rule.</p>
              <p>When setting it up, select the intended active platform destination, confirm the exact track URL, choose the redirect behaviour available in the editor, and save. If a campaign has its own redirect setting, check whether that campaign-specific setting takes precedence over the fanlink's general setting.</p>
              <div className="rounded-xl bg-secondary/60 p-4 text-foreground">
                <strong className="block mb-1">Important: app opening is not the same as autoplay.</strong>
                A valid universal/app link may open a streaming app when the device, operating system, browser and app support that handoff. MDistro Link cannot force Spotify or another service to launch, bypass a sign-in prompt, start playback automatically, or guarantee a stream. A listener may still need to tap Play.
              </div>
              <p>Test the public link on real devices and browsers before using it in paid campaigns. Keep a working web destination as a fallback whenever possible.</p>
            </FeatureSection>

            <FeatureSection id="pre-saves" icon={Music2} title="Pre-save campaigns">
              <p>Pre-save pages let fans connect with a supported streaming service and authorise the actions described in that service's permission screen. Create a campaign, enter the release details and release date, connect the required service if the feature asks you to, and test the complete fan journey before sharing.</p>
              <ul className="list-disc pl-5 space-y-2">
                <li>Explain clearly what the fan is being asked to authorise.</li>
                <li>Request only permissions needed for the feature.</li>
                <li>Do not promise a save or playlist action until the service confirms it.</li>
                <li>After release, verify that the destination resolves to the correct live release.</li>
              </ul>
              <p>Pre-save availability and supported actions can vary by service and account authorisation. A campaign visit or button click is not proof that a pre-save completed.</p>
            </FeatureSection>

            <FeatureSection id="artist-pages" icon={Users} title="Artist and campaign pages">
              <p>Artist bio pages and campaign pages provide a shareable place to present artist information and promotional destinations. Keep biographies, images, links and campaign copy accurate and ensure you have permission to use the material you publish.</p>
              <p>Campaign tools may provide campaign-specific links and reporting. Use a distinct link for each major traffic source or promotion when you need to compare performance.</p>
            </FeatureSection>

            <FeatureSection id="analytics" icon={BarChart3} title="Analytics and tracking">
              <p>Depending on the feature and tracking configuration, MDistro Link may report page views, outbound platform clicks, device or browser information, approximate location signals, referral information and campaign parameters such as UTM tags.</p>
              <ul className="list-disc pl-5 space-y-2">
                <li><strong className="text-foreground">Views:</strong> visits or page loads recorded by the platform.</li>
                <li><strong className="text-foreground">Outbound clicks:</strong> interactions that send a visitor toward a streaming destination.</li>
                <li><strong className="text-foreground">UTM parameters:</strong> campaign labels you add to links to help distinguish traffic sources.</li>
                <li><strong className="text-foreground">Third-party pixels:</strong> advertising measurement tools, only where configured and subject to the site's consent controls.</li>
              </ul>
              <p>An outbound click does not prove that a stream occurred, that a user listened to a song, or that a pre-save or playlist addition succeeded. For listening and royalty data, use the relevant streaming service or distributor reporting.</p>
            </FeatureSection>

            <FeatureSection id="spotify" icon={Radio} title="Spotify connection">
              <p>Where Spotify connection features are enabled, you may be asked to sign in to Spotify and approve specific permissions. Review the authorisation screen before granting access. You can manage or revoke third-party access through your Spotify account settings.</p>
              <p>MDistro Link does not control Spotify's app, playback, catalogue availability, account eligibility or API policies. Spotify branding and services remain subject to Spotify's own terms.</p>
            </FeatureSection>

            <FeatureSection id="privacy" icon={ShieldCheck} title="Privacy, cookies and consent">
              <p>Use the platform responsibly and provide only information needed for your links and campaigns. Do not place passwords, private contact details, sensitive personal data or confidential information in public URLs, UTM parameters or campaign names.</p>
              <p>Analytics and advertising technologies may be subject to consent choices and applicable law. Read the current <Link className="text-primary underline underline-offset-4" to="/privacy">Privacy Policy</Link>, <Link className="text-primary underline underline-offset-4" to="/cookies">Cookie Policy</Link> and <Link className="text-primary underline underline-offset-4" to="/terms">Terms &amp; Conditions</Link> for the formal rules and data-request information.</p>
            </FeatureSection>

            <FeatureSection id="best-practices" icon={Target} title="Campaign launch checklist">
              <ul className="space-y-3">
                {["Confirm the artist, track title, artwork and release details.","Open every platform destination and check it points to the right release.","Test the fanlink on Android, iPhone and desktop browsers where possible.","Check Smart Redirect behaviour and keep a valid fallback destination.","Test pre-save authorisation and completion messaging if applicable.","Use consistent campaign names and UTM tags for each advertising source.","Review consent settings and make sure your promotional claims are accurate.","Revisit analytics after launch; interpret clicks as clicks, not confirmed streams."].map((item) => <li key={item} className="flex gap-3"><CheckCircle2 className="w-5 h-5 text-primary shrink-0 mt-1" /><span>{item}</span></li>)}
              </ul>
            </FeatureSection>

            <FeatureSection id="troubleshooting" icon={FileText} title="Troubleshooting and support">
              <div className="space-y-4">
                <div><h3 className="font-semibold text-foreground">A link opens the browser instead of the app</h3><p>Check that the destination is a valid supported app/universal link, the app is installed and updated, and the device permits app-link handling. Browser settings and operating-system behaviour can change the result.</p></div>
                <div><h3 className="font-semibold text-foreground">Music does not start playing automatically</h3><p>This is controlled by the streaming service, app, device and user interaction policies. Ask the listener to press Play if needed; autoplay cannot be guaranteed by a fanlink.</p></div>
                <div><h3 className="font-semibold text-foreground">Analytics and streaming numbers do not match</h3><p>Fanlink visits and outbound clicks are different measurements from streams reported by streaming services. Allow for reporting delays and use the DSP or distributor dashboard for listening data.</p></div>
                <div><h3 className="font-semibold text-foreground">A destination is unavailable</h3><p>Check the URL, release availability, territory restrictions and whether the platform has published the release. Replace broken destinations before promoting the page.</p></div>
              </div>
              <p>For account or technical assistance, contact <a className="text-primary underline underline-offset-4" href="mailto:support@malpinohdistro.com.ng">support@malpinohdistro.com.ng</a> and include the public link and a description of the issue. Do not send passwords or access tokens.</p>
            </FeatureSection>

            <div className="rounded-2xl border border-border bg-card/50 p-6 mt-8">
              <h2 className="font-display text-xl font-bold mb-2">Ready to create your next campaign?</h2>
              <p className="text-muted-foreground mb-5">Go to your dashboard to create a fanlink or manage your existing campaigns.</p>
              <div className="flex flex-wrap gap-3">
                <Button asChild variant="hero"><Link to="/dashboard">Go to dashboard <ArrowRight className="w-4 h-4 ml-2" /></Link></Button>
                <Link to="/contact" className="inline-flex items-center gap-2 text-sm text-primary hover:underline">Contact support <ExternalLink className="w-4 h-4" /></Link>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-8">Guide last reviewed: 19 December 2026. Features can change as integrations, account permissions and platform policies are updated.</p>
          </article>
        </div>
      </div>
    </div>
    <Footer />
  </main>
);

export default PlatformGuide;
