<script lang="ts">
  import AddSongPanel from '$lib/components/admin/AddSongPanel.svelte';
  import NeteaseImportModal from '$lib/components/admin/NeteaseImportModal.svelte';
  import OverviewCard from '$lib/components/admin/OverviewCard.svelte';
  import SettingsModal from '$lib/components/admin/SettingsModal.svelte';
  import SongListCard from '$lib/components/admin/SongListCard.svelte';
  import { hasAdminMessage, hasImportPreview, hasToastableError, startsOnNeteasePanel } from '$lib/admin/result';
  import { untrack } from 'svelte';
  import { toast } from 'svelte-sonner';

  import type { PageData } from './$types';

  let { data, form }: { data: PageData; form?: import('$lib/admin/result').AdminActionResult | null } = $props();
  let importModalDismissed = $state(true);
  let settingsModalOpen = $state(false);
  let addPanelActive = $state(untrack(() => (startsOnNeteasePanel(form) ? 'netease' : 'manual')));

  const settingsError = $derived(form?.kind === 'profile-error' ? form.adminError : undefined);
  const importError = $derived(form?.kind === 'preview-import-error' ? form.adminError : undefined);

  $effect(() => {
    if (hasAdminMessage(form)) toast.success(form.adminMessage);
    if (hasToastableError(form)) toast.error(form.adminError);
  });

  $effect(() => {
    if (form?.kind === 'profile-error') {
      settingsModalOpen = true;
    }
  });

  $effect(() => {
    if (hasImportPreview(form)) {
      importModalDismissed = false;
    }
  });
</script>

<svelte:head>
  <title>后台管理 | QingKong Songlist</title>
</svelte:head>

<div class="space-y-6">
  <OverviewCard overview={data.dashboard.overview} onOpenSettings={() => (settingsModalOpen = true)} />

  <div class="grid items-start gap-6 xl:grid-cols-[420px_minmax(0,1fr)]">
    <AddSongPanel bind:active={addPanelActive} {form} />
    <SongListCard songs={data.dashboard.songs} />
  </div>
</div>

<SettingsModal settings={data.dashboard.settings} adminError={settingsError} bind:open={settingsModalOpen} />

{#if hasImportPreview(form) && !importModalDismissed}
  <NeteaseImportModal
    preview={form.importPreview}
    adminError={importError}
    onClose={() => (importModalDismissed = true)}
  />
{/if}
