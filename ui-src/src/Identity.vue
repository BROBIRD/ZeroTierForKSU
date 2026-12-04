<template>
  <van-cell-group inset>
    <van-cell center :title="t('identity.statusTitle')">
      <template #label>
        <span>{{ t('identity.statusDesc') }}</span>
      </template>
      <template #value>
        <span style="font-family: monospace">{{ address || t('common.unknown') }}</span>
      </template>
    </van-cell>
    <van-cell :title="t('identity.hintTitle')" :label="t('identity.hint')" />
  </van-cell-group>

  <van-cell-group inset style="margin-top: 12px">
    <van-empty v-if="files.length == 0" :description="t('identity.noFiles')" />
    <van-cell v-for="f in files" :key="f.name" :title="f.name" :label="fileMeta(f)">
      <template #right-icon>
        <div style="display: flex; gap: 6px; align-items: center">
          <van-tag v-if="!f.exists" type="warning">{{ t('identity.notFound') }}</van-tag>
          <van-button v-if="f.exists" size="small" plain @click="openView(f)">{{ t('identity.view') }}</van-button>
          <van-button size="small" type="primary" plain @click="openImport(f)">{{ t('identity.importButton') }}</van-button>
        </div>
      </template>
    </van-cell>
  </van-cell-group>

  <!-- import dialog -->
  <van-popup v-model:show="importShow" round :style="{ width: '92%', maxHeight: '88%' }" close-on-popstate>
    <div style="padding: 16px">
      <div style="font-weight: bold; margin-bottom: 4px">{{ t('identity.importTitle').replace('{name}', importName) }}</div>
      <div style="font-size: 12px; color: #999; margin-bottom: 8px">{{ t('identity.importDesc') }}</div>
      <textarea v-model="importContent" :placeholder="t('identity.contentPlaceholder')"
        style="width: 100%; min-height: 160px; border: 1px solid #e5e5e5; border-radius: 8px; padding: 8px; font-family: monospace; font-size: 12px; background: transparent; color: inherit"></textarea>
      <div style="display: flex; justify-content: flex-end; gap: 8px; margin-top: 12px">
        <van-button size="small" @click="importShow = false">{{ t('planet.cancel') }}</van-button>
        <van-button size="small" type="primary" :loading="importSaving" @click="saveImport">{{ t('planet.save') }}</van-button>
      </div>
    </div>
  </van-popup>

  <!-- view dialog -->
  <van-popup v-model:show="viewShow" round :style="{ width: '92%', maxHeight: '88%' }" close-on-popstate>
    <div style="padding: 16px">
      <div style="font-weight: bold; margin-bottom: 8px; font-family: monospace">{{ viewName }}</div>
      <pre
        style="white-space: pre-wrap; word-break: break-all; font-size: 12px; font-family: monospace; background: rgba(128,128,128,0.08); padding: 8px; border-radius: 8px; max-height: 50vh; overflow-y: auto">{{ viewContent }}</pre>
      <div style="display: flex; justify-content: flex-end; margin-top: 12px">
        <van-button size="small" @click="viewShow = false">{{ t('planet.cancel') }}</van-button>
      </div>
    </div>
  </van-popup>
</template>

<script setup>
import { MODDIR, execCmd } from './tools'
import { useI18n } from './locales'
import { showConfirmDialog, showToast } from 'vant'

const { t } = useI18n()

const files = ref([])
const address = ref('')
const loading = ref(false)

const importShow = ref(false)
const importName = ref('')
const importContent = ref('')
const importSaving = ref(false)

const viewShow = ref(false)
const viewName = ref('')
const viewContent = ref('')

const SECRET_FILES = ['identity.secret', 'authtoken.secret']

const fileMeta = (f) => {
  if (!f.exists) return t('identity.notFound')
  const size = f.size < 1024 ? `${f.size} B` : `${(f.size / 1024).toFixed(1)} KB`
  const time = f.mtime ? new Date(f.mtime * 1000).toLocaleString() : ''
  return `${size} · ${time}`
}

const loadIdentity = async () => {
  loading.value = true
  try {
    const res = await execCmd(`sh ${MODDIR}/api.sh identity list`)
    const info = JSON.parse(res || '{}')
    files.value = Array.isArray(info.files) ? info.files : []
    address.value = info.address || ''
  } catch (e) {
    console.error(e)
    showToast(t('identity.loadFailed'))
  } finally {
    loading.value = false
  }
}

const b64Decode = (b64) => decodeURIComponent(escape(atob(String(b64 || '').replace(/\s+/g, ''))))
const b64Encode = (content) => btoa(unescape(encodeURIComponent(content)))

const openView = async (f) => {
  try {
    const b64 = await execCmd(`sh ${MODDIR}/api.sh identity show ${f.name}`)
    viewName.value = f.name
    viewContent.value = b64Decode(b64)
    viewShow.value = true
  } catch (e) {
    console.error(e)
    showToast(t('identity.showFailed'))
  }
}

const openImport = (f) => {
  importName.value = f.name
  importContent.value = ''
  importShow.value = true
}

const doImport = async () => {
  const content = importContent.value.trim()
  if (!content) {
    showToast(t('identity.contentRequired'))
    return
  }
  importSaving.value = true
  try {
    await execCmd(`sh ${MODDIR}/api.sh identity import ${importName.value} '${b64Encode(content)}'`)
    importShow.value = false
    showToast(t('identity.imported'))
    await loadIdentity()
  } catch (e) {
    console.error(e)
    showToast(t('identity.importFailed'))
  } finally {
    importSaving.value = false
  }
}

const saveImport = () => {
  if (importName.value === 'identity.secret') {
    showConfirmDialog({
      title: t('identity.warnTitle'),
      message: t('identity.warnMessage'),
    }).then(() => doImport()).catch(() => { })
  } else {
    doImport()
  }
}

loadIdentity()
</script>
