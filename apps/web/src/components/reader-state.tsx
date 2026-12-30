"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { Copy } from "@/lib/reader-copy";

export function LoadingBlock({ label }: { label: string }) {
  return (
    <div role="status" aria-live="polite" className="space-y-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <Skeleton className="h-16" />
      <Skeleton className="h-40" />
      <Skeleton className="h-40" />
    </div>
  );
}

export function DetailFallback() {
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(16rem,0.8fr)]" aria-hidden="true">
      <Skeleton className="h-72" />
      <Skeleton className="h-72" />
    </div>
  );
}

export function ErrorBlock({ copy, onRetry }: { copy: Copy; onRetry: () => void }) {
  return (
    <Card role="alert" className="shadow-none">
      <CardHeader>
        <CardTitle>
          <h2 className="font-serif text-2xl">{copy.errorTitle}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm leading-6">{copy.errorLead}</p>
        <pre className="overflow-x-auto rounded-md bg-muted px-3 py-2 text-sm">npm run dev</pre>
        <p className="text-sm leading-6">{copy.errorHealth}</p>
        <p>
          <a
            className="inline-flex min-h-11 items-center break-all text-sm underline underline-offset-4"
            href="http://127.0.0.1:4317/health"
          >
            http://127.0.0.1:4317/health
          </a>
        </p>
        <Button type="button" className="min-h-11" onClick={onRetry}>
          {copy.retry}
        </Button>
      </CardContent>
    </Card>
  );
}

export function EmptyBlock({ title, body }: { title: string; body: string }) {
  return (
    <Card className="shadow-none">
      <CardHeader>
        <CardTitle>
          <h2 className="font-serif text-2xl">{title}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm leading-6">{body}</p>
      </CardContent>
    </Card>
  );
}
