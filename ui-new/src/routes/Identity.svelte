<script lang="ts">
  import { onMount } from "svelte";
  import { pop } from "@/lib/router";
  import { t } from "svelte-i18n";
  import {
    ArrowLeft,
    Fingerprint,
    KeyRound,
    Eye,
    Upload,
    Loader2,
    FileKey2,
    Copy,
  } from "lucide-svelte";
  import Button from "@/lib/components/ui/button/Button.svelte";
  import Label from "@/lib/components/ui/label/Label.svelte";
  import { KsuApi } from "@/api/ksu";
  import type { IdentityFile, IdentityListInfo } from "@/types/zerotier";
  import { toast } from "@/stores/toast";
  import { confirm as confirmStore } from "@/stores/confirm";
  import { cn } from "@/lib/utils";

  let loading = true;
  let info: IdentityListInfo = { address: "", files: [] };

  // import dialog state
  let importOpen = false;
  let importName = "";
  let importContent = "";
  let importSaving = false;

  // view dialog state
  let viewOpen = false;
  let viewName = "";
  let viewContent = "";

  const SECRET_FILES = new Set(["identity.secret", "authtoken.secret"]);

  function fileIcon(name: string) {
    return name === "authtoken.secret" ? KeyRound : Fingerprint;
  }

  function formatSize(bytes: number): string {
    if (!bytes && bytes !== 0) return "-";
    if (bytes < 1024) return `${bytes} B`;
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  function formatTime(unixSeconds: number): string {
    if (!unixSeconds) return "-";
    const diff = Date.now() - unixSeconds * 1000;
    if (diff < 60000) return $t("common.time.justNow");
    if (diff < 3600000)
      return `${Math.floor(diff / 60000)}${$t("common.time.minutes")} ${$t("common.time.ago")}`;
    if (diff < 86400000)
      return `${Math.floor(diff / 3600000)}${$t("common.time.hours")} ${$t("common.time.ago")}`;
    return `${Math.floor(diff / 86400000)}${$t("common.time.days")} ${$t("common.time.ago")}`;
  }

  async function loadIdentity() {
    loading = true;
    try {
      info = await KsuApi.identityList();
      if (KsuApi.getDebug()) console.log("[Identity] Loaded:", info);
    } catch (e: any) {
      toast.error($t("identity.toasts.loadFailed", { values: { error: e.message || e } }));
    } finally {
      loading = false;
    }
  }

  async function openView(name: string) {
    try {
      viewName = name;
      viewContent = await KsuApi.identityShow(name);
      viewOpen = true;
    } catch (e: any) {
      toast.error($t("identity.toasts.showFailed", { values: { error: e.message || e } }));
    }
  }

  async function copyContent(content: string, name: string) {
    try {
      await navigator.clipboard.writeText(content);
      toast.success($t("identity.toasts.copied", { values: { name } }));
    } catch {
      toast.error($t("identity.toasts.copyFailed"));
    }
  }

  function openImport(name: string) {
    importName = name;
    importContent = "";
    importOpen = true;
  }

  function closeImport() {
    importOpen = false;
  }

  async function saveImport() {
    const content = importContent.trim();
    if (!content) {
      toast.error($t("identity.toasts.contentRequired"));
      return;
    }
    const isSecret = SECRET_FILES.has(importName);
    const doImport = async () => {
      importSaving = true;
      try {
        await KsuApi.identityImport(importName, content);
        toast.success(
          $t("identity.toasts.imported", {
            values: { name: importName },
          }),
        );
        importOpen = false;
        await loadIdentity();
      } catch (e: any) {
        toast.error($t("identity.toasts.importFailed", { values: { error: e.message || e } }));
      } finally {
        importSaving = false;
      }
    };

    if (importName === "identity.secret") {
      // overwriting the node identity changes the node address
      confirmStore.open({
        title: $t("identity.import.warnTitle"),
        message: $t("identity.import.warnMessage"),
        confirmText: $t("identity.import.confirm"),
        variant: "destructive",
        onConfirm: doImport,
      });
    } else {
      doImport();
    }
  }

  onMount(() => {
    loadIdentity();
  });
</script>

<div class="p-4 space-y-4 pb-24">
  <div
    class="sticky top-0 z-50 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 py-4 -mt-4 -mx-4 px-4 border-b mb-6 flex items-center gap-2"
  >
    <Button variant="ghost" size="icon" on:click={() => pop()}>
      <ArrowLeft class="h-6 w-6" />
    </Button>
    <h1 class="text-2xl font-bold tracking-tight">{$t("identity.title")}</h1>
  </div>

  <!-- Current node identity -->
  <div class="rounded-xl border bg-card text-card-foreground shadow-sm p-4">
    <div class="flex items-center gap-3">
      <div class="bg-primary/10 p-2 rounded-full text-primary">
        <Fingerprint class="h-5 w-5" />
      </div>
      <div>
        <div class="font-medium">{$t("identity.status.title")}</div>
        <div class="text-xs text-muted-foreground">{$t("identity.status.desc")}</div>
      </div>
    </div>
    <div class="mt-3 text-xs text-muted-foreground border-t pt-3">
      {$t("identity.status.nodeId")}:
      <span class="font-mono text-foreground">{info.address || $t("common.unknown")}</span>
    </div>
    <p class="mt-2 text-xs text-muted-foreground leading-relaxed">
      {$t("identity.status.hint")}
    </p>
  </div>

  {#if loading}
    <div class="text-center py-12 text-muted-foreground flex flex-col items-center gap-2">
      <Loader2 class="h-8 w-8 animate-spin opacity-50" />
      <span>{$t("common.loading")}</span>
    </div>
  {:else}
    <div class="grid gap-3">
      {#each info.files as f (f.name)}
        {@const Icon = fileIcon(f.name)}
        <div
          class="flex flex-col gap-3 p-4 rounded-xl border bg-card text-card-foreground shadow-sm"
        >
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2 min-w-0">
              <Icon
                class={cn(
                  "h-5 w-5 shrink-0",
                  f.exists ? "text-primary" : "text-muted-foreground/50",
                )}
              />
              <span class="font-mono font-bold truncate">{f.name}</span>
            </div>
            <div class="flex items-center gap-1 shrink-0">
              {#if f.exists}
                <Button
                  variant="ghost"
                  size="icon"
                  class="h-8 w-8"
                  title={$t("identity.view")}
                  on:click={() => openView(f.name)}
                >
                  <Eye class="h-4 w-4" />
                </Button>
              {/if}
              <Button
                variant="ghost"
                size="icon"
                class="h-8 w-8"
                title={$t("identity.import.button")}
                on:click={() => openImport(f.name)}
              >
                <Upload class="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div class="flex items-center justify-between text-xs text-muted-foreground">
            <span>
              {#if f.exists}
                {formatSize(f.size)} · {formatTime(f.mtime)}
              {:else}
                {$t("identity.notFound")}
              {/if}
            </span>
            {#if f.name === "identity.secret"}
              <span class="text-muted-foreground/80">{$t("identity.badge.identity")}</span>
            {:else if f.name === "authtoken.secret"}
              <span class="text-muted-foreground/80">{$t("identity.badge.authtoken")}</span>
            {:else}
              <span class="text-muted-foreground/80">{$t("identity.badge.public")}</span>
            {/if}
          </div>
        </div>
      {/each}
    </div>
  {/if}
</div>

{#if importOpen}
  <div
    class="fixed inset-0 bg-background/80 backdrop-blur-sm z-[100]"
    on:click={closeImport}
    role="presentation"
  >
    <div
      class="fixed left-[50%] top-[50%] z-[101] grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 border bg-card p-6 shadow-lg duration-200 sm:rounded-lg max-h-[85vh] overflow-y-auto"
      on:click|stopPropagation
      on:keydown|stopPropagation
      role="dialog"
      aria-modal="true"
      tabindex="-1"
    >
      <div class="flex flex-col space-y-1.5 text-center sm:text-left">
        <h2 class="text-lg font-semibold leading-none tracking-tight">
          {$t("identity.import.title", { values: { name: importName } })}
        </h2>
        <p class="text-sm text-muted-foreground">{$t("identity.import.desc")}</p>
      </div>

      <div class="grid gap-2">
        <Label for="identity-content">{$t("identity.import.content")}</Label>
        <textarea
          id="identity-content"
          class="flex w-full min-h-[160px] rounded-md border border-input bg-transparent px-3 py-2 text-sm font-mono shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
          placeholder={$t("identity.import.contentPlaceholder")}
          bind:value={importContent}
          disabled={importSaving}
        ></textarea>
      </div>

      <div class="flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2 gap-2">
        <Button variant="outline" on:click={closeImport} disabled={importSaving}>
          {$t("common.cancel")}
        </Button>
        <Button on:click={saveImport} disabled={importSaving}>
          {importSaving ? $t("common.saving") : $t("common.save")}
        </Button>
      </div>
    </div>
  </div>
{/if}

{#if viewOpen}
  <div
    class="fixed inset-0 bg-background/80 backdrop-blur-sm z-[100]"
    on:click={() => (viewOpen = false)}
    role="presentation"
  >
    <div
      class="fixed left-[50%] top-[50%] z-[101] grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 border bg-card p-6 shadow-lg duration-200 sm:rounded-lg max-h-[85vh] overflow-y-auto"
      on:click|stopPropagation
      on:keydown|stopPropagation
      role="dialog"
      aria-modal="true"
      tabindex="-1"
    >
      <div class="flex items-center justify-between">
        <h2 class="text-lg font-semibold leading-none tracking-tight flex items-center gap-2">
          <FileKey2 class="h-5 w-5 text-primary" />
          {viewName}
        </h2>
        <Button
          variant="ghost"
          size="icon"
          class="h-8 w-8"
          title={$t("common.copy")}
          on:click={() => copyContent(viewContent, viewName)}
        >
          <Copy class="h-4 w-4" />
        </Button>
      </div>
      <pre
        class="text-xs font-mono whitespace-pre-wrap break-all bg-muted/50 p-3 rounded-md max-h-[50vh] overflow-y-auto">{viewContent}</pre
      >
      <div class="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
        <Button variant="outline" on:click={() => (viewOpen = false)}>
          {$t("common.cancel")}
        </Button>
      </div>
    </div>
  </div>
{/if}
