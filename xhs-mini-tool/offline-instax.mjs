import { readFileSync } from 'node:fs'

// Both the XHS mini-tool and the phone demo use the same guest tin box.
export function applyOfflineInstax(source) {
  const cache = readFileSync(new URL('./offline-box-cache-snippet.ts', import.meta.url), 'utf8')

  function replaceBetween(start, end, replacement) {
    const from = source.indexOf(start)
    const to = source.indexOf(end, from + start.length)
    if (from < 0 || to < 0) throw new Error('Missing offline Instax marker: ' + start)
    source = source.slice(0, from) + replacement + source.slice(to)
  }

  replaceBetween('  const reloadBoxPhotos =', '  useEffect(() => {\n    if (!frameName)', cache + `
  const openMyBox = async () => {
    if (busy) return
    setBusy(true)
    setStatus('')
    try {
      const cached = await loadOfflineBoxPhotos()
      setBoxPhotos(cached)
      setBoxOwnerName('离线访客')
      setNewestPhotoId(cached[0]?.id ?? null)
      setBoxSyncStatus(cached.length
        ? '已从本地缓存恢复 ' + cached.length + ' 张拍立得'
        : '铁盒还是空空的，新作品会保存在本地')
      setStep('boxing')
    } catch (error) {
      setStatus(error instanceof Error ? error.message : '本地铁盒读取失败')
    } finally {
      setBusy(false)
    }
  }

  const retryBoxSync = async () => {
    setBoxSyncStatus('小红书离线版不支持云端同步；更多功能见工作室网站')
  }

  const deleteBoxPhoto = async (photo: PawCreamStoredPhoto) => {
    if (busy) throw new Error('请等待上一项操作完成')
    setBusy(true)
    try {
      await deleteOfflineBoxPhoto(photo.id)
      setBoxPhotos(current => current.filter(item => item.id !== photo.id))
      setNewestPhotoId(null)
      setBoxSyncStatus('已从本地缓存删除这张拍立得')
    } catch (error) {
      setBoxSyncStatus(error instanceof Error ? error.message : '删除本地拍立得失败')
      throw error
    } finally {
      setBusy(false)
    }
  }

`)

  replaceBetween('  const placeInBox =', '  const renderEditableComposite =', `  const placeInBox = async () => {
    if (!frameMeta || !frameName || !allSlotsFilled || busy) return
    setBusy(true)
    setStatus('正在保存这一刻…')
    try {
      const blob = await composeFinishedPhoto(transparentFrameSrc, frameMeta, photos)
      const saved: PawCreamStoredPhoto = {
        id: 'offline-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
        ownerId: 'offline-session',
        ownerName: '离线访客',
        imageBlob: blob,
        sourceBlobs: frameMeta.slots.map((_, index) => photos[index]!.sourceBlob),
        frameName, visibility: 'private',
        createdAt: new Date().toISOString(),
        cloudSynced: false,
      }
      const previousPhotos = boxPhotos.length
        ? boxPhotos
        : await loadOfflineBoxPhotos().catch(() => boxPhotos)
      let boxPhoto = saved
      let cacheMessage = ''
      try {
        boxPhoto = await saveOfflineBoxPhoto(saved)
        cacheMessage = '已保存在本地，最多保留最近 ' + offlineBoxCacheLimit() + ' 张拍立得'
      } catch (error) {
        cacheMessage = '本次拍立得未能写入本地缓存：' +
          (error instanceof Error ? error.message : '缓存失败') + '，当前页面仍可查看'
      }
      const nextPhotos = [boxPhoto, ...previousPhotos.filter(item => item.id !== boxPhoto.id)]
        .slice(0, offlineBoxCacheLimit())
      setBoxOwnerName('离线访客')
      setBoxPhotos(nextPhotos)
      setNewestPhotoId(boxPhoto.id)
      setStep('boxing')
      setStatus('')
      setBoxSyncStatus(cacheMessage)
    } catch (error) {
      setStatus(error instanceof Error ? error.message : '生成拍立得失败')
    } finally { setBusy(false) }
  }

`)

  // Keep the previous photos when the guest chooses to make another print.
  replaceBetween('                  setBoxPhotos([])', "                  setStep('select')", '')
  return source
}
