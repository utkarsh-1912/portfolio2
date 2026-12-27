'use client';
import React from 'react';
import { useForm, useWatch, type Control } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { ArrowRight, ArrowUpRight, Check, Copy } from 'lucide-react';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { SectionHeading } from '@/components/ui/section-heading';
import { ChromeMark } from '@/components/ui/chrome-mark';
import { RollText } from '@/components/ui/roll-text';
import { FixMessage } from '@/components/ui/fix-message';
import { buildMessage, emailBody } from '@/lib/fix';
import { nextSeq, record } from '@/lib/session-log';
import { trackEvent } from '@/lib/analytics';
import { getSocialLinks } from '@/components/ui/social-links';
import { handleFormSubmission } from '@/lib/actions';
import { formSchema } from '@/lib/schemas';

const EMAIL = 'utkarshofficial1912@gmail.com';
const PHONE_DISPLAY = '(+91) 639-494-8921';
const PHONE_HREF = 'tel:+916394948921';

// Underlined, borderless fields to match the editorial layout
const fieldClass =
  'h-12 rounded-none border-0 border-b border-input bg-transparent px-0 text-base shadow-none focus-visible:border-foreground focus-visible:ring-0 focus-visible:ring-offset-0';

/** The form's contents as the FIX Email message (35=C) they'd be on a trading session, updated as you type. */
function WirePreview({ control }: { control: Control<z.infer<typeof formSchema>> }) {
  const [name, message] = useWatch({ control, name: ['name', 'message'] });
  // The clock only exists in the browser, so this is filled in after the page loads
  const [time, setTime] = React.useState<Date | null>(null);
  React.useEffect(() => setTime(new Date()), [name, message]);
  const fields = time && buildMessage({ type: 'C', sender: 'VISITOR', target: 'UTKARSH', seq: nextSeq(), time }, emailBody(name || '…', message || '…'));
  return (
    <div>
      <p className="text-sm text-muted-foreground">Your message as FIX, the protocol I work with</p>
      <div tabIndex={0} role="group" aria-label="FIX message preview" className="mt-2 max-h-40 min-h-[6.5rem] overflow-y-auto rounded-xl bg-background p-4">{fields && <FixMessage fields={fields} />}</div>
    </div>
  );
}

export function ContactSection({ heroData }: { heroData?: any }) {
  const { toast } = useToast();
  const [isPending, startTransition] = React.useTransition();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      email: '',
      message: '',
      website: '',
    },
  });

  function onSubmit(values: z.infer<typeof formSchema>) {
    startTransition(async () => {
      const result = await handleFormSubmission(values);
      if (result.success) {
        trackEvent('contact_submit');
        record('C', 'You sent me a message', emailBody(values.name, values.message));
        record('C', 'Got it. I\'ll reply by email', emailBody(values.name, 'Received', true), true);
        toast({
          title: 'Message sent',
          description: result.message,
        });
        form.reset();
        setSent(true);
        setTimeout(() => setSent(false), 4000);
      } else {
        toast({
          title: 'Something went wrong',
          description: result.message || 'Please try again.',
          variant: 'destructive',
        });
      }
    });
  }

  const socials = getSocialLinks(heroData);
  const [sent, setSent] = React.useState(false);
  const [copied, setCopied] = React.useState(false);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      trackEvent('copy_email', { source: 'contact' });
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({ title: 'Copy failed', description: EMAIL });
    }
  };

  return (
    <section id="contact" className="panel band py-16 max-md:py-10 md:py-24">
      <div className="container">
        <ChromeMark scroll="enter" className="mx-auto -mb-10 -mt-6 w-72 max-md:-mb-4 max-md:-ml-3 max-md:w-44 sm:w-80 lg:absolute lg:-top-6 lg:right-[4%] lg:m-0 lg:w-[34rem]" />
        <SectionHeading title="Let's build something" className="relative lg:pt-44 [&_h2]:lg:text-[clamp(4.5rem,8.4vw,9rem)]" />

        <div className="relative grid gap-16 max-md:gap-10 lg:grid-cols-12">
          {/* Direct contact */}
          <div className="lg:col-span-6">
            <p data-reveal="up" className="eyebrow">Email</p>
            <a
              href={`mailto:${EMAIL}`}
              data-reveal="up"
              className="group mt-3 inline-flex max-w-full items-center gap-2 font-headline text-[clamp(1.05rem,5.4vw,1.5rem)] font-semibold tracking-tight transition-colors hover:text-primary sm:text-3xl xl:text-4xl"
            >
              <span className="link-draw">{EMAIL}</span>
              <ArrowUpRight className="h-6 w-6 shrink-0 transition-transform duration-300 group-hover:-translate-y-1 group-hover:translate-x-1" />
            </a>
            <div data-reveal="up" className="mt-4">
              <button
                type="button"
                onClick={copyEmail}
                className="inline-flex items-center gap-1.5 rounded-full border border-border px-3.5 py-1.5 font-mono text-[11px] max-md:min-h-11 uppercase tracking-widest text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground"
              >
                {copied ? <Check className="check-draw h-3.5 w-3.5 text-primary" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy email'}
              </button>
              <span className="sr-only" aria-live="polite">{copied ? 'Email copied to clipboard' : ''}</span>
            </div>

            <dl className="mt-12 grid gap-8 max-md:mt-6 max-md:grid-cols-2 max-md:gap-4 sm:grid-cols-2">
              <div data-reveal="up" style={{ '--i': 1 } as React.CSSProperties}>
                <dt className="eyebrow">Phone</dt>
                <dd className="mt-2">
                  <a href={PHONE_HREF} className="link-draw text-lg max-md:inline-flex max-md:min-h-11 max-md:items-center max-md:text-base">{PHONE_DISPLAY}</a>
                </dd>
              </div>
              {socials.length > 0 && (
                <div data-reveal="up" style={{ '--i': 2 } as React.CSSProperties}>
                  <dt className="eyebrow">Elsewhere</dt>
                  <dd className="mt-2 flex flex-col gap-1.5 max-md:gap-0">
                    {socials.map((s) => (
                      <a key={s.label} href={s.href} target="_blank" rel="noreferrer" className="group inline-flex items-center gap-1 text-lg max-md:min-h-11">
                        <span className="link-draw">{s.label}</span>
                        <ArrowUpRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                      </a>
                    ))}
                  </dd>
                </div>
              )}
            </dl>
          </div>

          {/* Form */}
          <div data-reveal="up" style={{ '--i': 1 } as React.CSSProperties} className="lg:col-span-6">
            <div data-spotlight className="rounded-3xl border border-border bg-card p-6 sm:p-10">
              <p className="eyebrow">Send a message</p>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="mt-6 space-y-8">
                  {/* Honeypot: off-screen and skipped by keyboard and screen readers; bots tend to fill it */}
                  <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
                    <label>
                      Website
                      <input type="text" tabIndex={-1} autoComplete="off" {...form.register('website')} />
                    </label>
                  </div>
                  <div className="grid gap-8 sm:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm text-muted-foreground">Name</FormLabel>
                          <FormControl>
                            <Input autoComplete="name" className={fieldClass} {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm text-muted-foreground">Email</FormLabel>
                          <FormControl>
                            <Input type="email" autoComplete="email" className={fieldClass} {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <FormField
                    control={form.control}
                    name="message"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm text-muted-foreground">Message</FormLabel>
                        <FormControl>
                          <Textarea
                            rows={5}
                            placeholder="Tell me a little about your project…"
                            className={`${fieldClass} h-auto min-h-[140px] resize-none py-3`}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <WirePreview control={form.control} />
                  <button
                    type="submit"
                    disabled={isPending}
                    data-magnetic
                    className="group inline-flex h-12 items-center gap-2 rounded-full bg-primary px-7 text-base font-medium text-primary-foreground transition-opacity disabled:opacity-50"
                  >
                    <RollText>{isPending ? 'Sending…' : sent ? 'Sent' : 'Send message'}</RollText>
                    {sent
                      ? <Check className="check-draw pop h-4 w-4" aria-hidden="true" />
                      : <ArrowRight className={isPending ? 'h-4 w-4 animate-pulse' : 'h-4 w-4 transition-transform duration-300 group-hover:translate-x-1'} aria-hidden="true" />}
                  </button>
                </form>
              </Form>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
