"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Mail, MapPin, Phone, Send } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { contactFormSchema } from "@/schemas";

type ContactValues = z.infer<typeof contactFormSchema>;

export default function ContactPage() {
  const {
    register,
    reset,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ContactValues>({
    resolver: zodResolver(contactFormSchema),
  });

  async function onSubmit(values: ContactValues) {
    const subject = `CaterPro inquiry: ${values.eventType}`;
    const body = `Name: ${values.name}\nEmail: ${values.email}\n\n${values.message}`;
    toast.info("Opening your email app...");
    window.location.assign(
      `mailto:concierge@caterpro.bd?subject=${encodeURIComponent(
        subject
      )}&body=${encodeURIComponent(body)}`
    );
    reset();
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <Badge variant="accent">Concierge Support</Badge>
        <h1 className="mt-3 font-display text-4xl font-bold text-primary sm:text-5xl">
          Contact CaterPro
        </h1>
        <p className="mt-2.5 text-muted-foreground">
          Questions about large-scale corporate catering, partner verification,
          or payment support? Write to our Dhaka operations team.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          {[
            {
              icon: MapPin,
              title: "Dhaka Culinary HQ",
              text: "Level 6, Gulshan Avenue, Gulshan 2, Dhaka 1212, Bangladesh",
            },
            {
              icon: Phone,
              title: "Operations Desk",
              text: "+880 1711-000-450 (Daily, 9:00 AM – 10:00 PM BST)",
            },
            {
              icon: Mail,
              title: "Email",
              text: "concierge@caterpro.bd",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.title} className="p-5 flex items-start gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="font-display text-xl font-semibold text-foreground">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {item.text}
                  </p>
                </div>
              </Card>
            );
          })}
        </div>

        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="text-2xl text-primary">
              Send a Concierge Message
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="c-name">Your Name</Label>
                  <Input
                    id="c-name"
                    placeholder="Tariq Ahmed"
                    {...register("name")}
                  />
                  {errors.name ? (
                    <p className="text-xs text-destructive">
                      {errors.name.message}
                    </p>
                  ) : null}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="c-email">Email</Label>
                  <Input
                    id="c-email"
                    type="email"
                    placeholder="tariq@example.com"
                    {...register("email")}
                  />
                  {errors.email ? (
                    <p className="text-xs text-destructive">
                      {errors.email.message}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="c-event">Event or Inquiry Type</Label>
                <Input
                  id="c-event"
                  placeholder="Wedding Banquet / Corporate Town Hall / Partner Inquiry"
                  {...register("eventType")}
                />
                {errors.eventType ? (
                  <p className="text-xs text-destructive">
                    {errors.eventType.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="c-msg">Message</Label>
                <Textarea
                  id="c-msg"
                  placeholder="Tell us about your event date, expected guest count, or question..."
                  {...register("message")}
                />
                {errors.message ? (
                  <p className="text-xs text-destructive">
                    {errors.message.message}
                  </p>
                ) : null}
              </div>

              <Button type="submit" disabled={isSubmitting}>
                <Send className="h-4 w-4" />
                Send Message
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
