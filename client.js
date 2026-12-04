window.__ModuleLoader__.load({
  id: '@local/dsh-app-snapshot',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const DICTS = {
      en: {
        title: 'App Snapshot', saved: 'Snapshot added', description: 'Capture a window and put it in your input. Nothing is sent until you press send.',
        shortcut: 'Shortcut', both: 'Both Command keys', off: 'Off', sound: 'Shutter sound', reduceMotion: 'Reduce motion',
        save: 'Save settings', saving: 'Saving…', close: 'Close', screen: 'Screen recording', accessibility: 'Accessibility', granted: 'Granted', denied: 'Not granted', refresh: 'Refresh', authorize: 'Authorize',
        permissionHint: 'Approve access in macOS Privacy & Security. Restart DSH if a change has not taken effect.', permissionWhy: 'Appshots are captured only when you press the shortcut. There is no background recording and no automatic send.',
        captureTab: 'Capture', historyTab: 'Snapshots', permissionsTab: 'Permissions',
        heroTitle: 'Capture the window in front of you', heroHint: 'Press both Command keys while another app is frontmost.',
        changeShortcut: 'Change shortcut', tryIt: 'Try it', captureMode: 'Capture mode', modeFront: 'Current window', modePicker: 'Choose window', modeHover: 'Point at window',
        modeFrontHint: 'The frontmost window, instantly.', modePickerHint: 'Pick from open windows, even while DSH is frontmost.', modeHoverHint: 'Capture the window under the pointer immediately, with no selection layer.',
        afterCapture: 'After capture', afterInsert: 'Add to input', afterAnnotate: 'Annotate first', afterCopy: 'Copy only',
        feedback: 'Feedback', soundHint: 'Play the macOS shutter sound.',
        reduceMotionHint: 'Skip the shutter animation.', history: 'Snapshots', historyEmpty: 'No snapshots yet', historyEmptyHint: 'Capture a window or press the shortcut. Snapshots live in memory only.',
        historyMeta: 'In memory only', clear: 'Clear', clearConfirm: 'Click again to clear', historyNote: 'Up to 20 snapshots, cleared when DSH exits. Hover a snapshot to add, annotate or delete it.',
        addToInput: 'Add to input', annotate: 'Annotate', remove: 'Delete', permissionsTitle: 'System permissions', diagnostics: 'Diagnostics', nativeReady: 'Native helper running', nativeDown: 'Native helper unavailable', lastError: 'Last error', selfCheck: 'Run check', none: 'None',
        capture: 'Capture', cancel: 'Cancel', pickerTitle: 'Choose a window', pickerHoverTitle: 'Point at a window', pickerHint: 'Search by app or window title', pickerHoverHint: 'Move the pointer over the window you want, then click. Nothing is read until you click.', allWindows: 'Windows', captureWindow: 'Capture', noWindows: 'No capturable windows', pickerFailed: 'Could not list windows',
        annotateTitle: 'Annotate snapshot', blur: 'Blur', rect: 'Rectangle', arrow: 'Arrow', undo: 'Undo', apply: 'Add to input', annotateHint: 'Blur and shapes are baked into the image. The original stays in Snapshots.',
        copied: 'Snapshot copied', copyFailed: 'Could not copy the snapshot', captureFailed: 'Capture failed', busy: 'Capturing…',
        incompatible: 'This DSH version does not expose the required draft image adapter.', locked: 'Wait until the input is editable.', unsupported: 'The current model does not support this image type.', tooMany: 'The input has reached its image count limit.', tooLarge: 'The snapshot exceeds the image size limit.', retry: 'Retry', clearPending: 'Discard',
      },
      zh: {
        title: '应用快照', saved: '快照已加入', description: '截取一个窗口放进输入框。按下发送之前，不会提交任何内容。',
        shortcut: '快捷键', both: '同时按左右两个 ⌘', off: '关闭', sound: '截屏音效', reduceMotion: '减少动态效果',
        save: '保存设置', saving: '保存中…', close: '关闭', screen: '屏幕录制', accessibility: '辅助功能', granted: '已授权', denied: '未授权', refresh: '刷新', authorize: '授权',
        permissionHint: '请在 macOS「隐私与安全性」中批准权限；若仍未生效，请重启 DSH。', permissionWhy: '只有按下快捷键时才会生成快照；不后台录屏，也不会自动发送。',
        captureTab: '捕获', historyTab: '快照箱', permissionsTab: '权限',
        heroTitle: '把眼前的窗口递给 AI', heroHint: '在其他应用位于前台时，同时按左右两个 ⌘。',
        changeShortcut: '更改快捷键', tryIt: '试一次', captureMode: '捕获方式', modeFront: '当前窗口', modePicker: '选择窗口', modeHover: '鼠标指向',
        modeFrontHint: '直接截取最前面的窗口。', modePickerHint: '从打开的窗口里选，即使 DSH 在前台。', modeHoverHint: '直接截取鼠标指向的窗口，不显示选择层。',
        afterCapture: '捕获后', afterInsert: '加入输入框', afterAnnotate: '先标注', afterCopy: '仅复制',
        feedback: '反馈', soundHint: '播放 macOS 截屏快门声。',
        reduceMotionHint: '跳过快门收缩动画。', history: '快照箱', historyEmpty: '还没有快照', historyEmptyHint: '捕获一个窗口，或按快捷键。快照只保存在内存里。',
        historyMeta: '仅保存在内存', clear: '清空', clearConfirm: '再点一次清空', historyNote: '最多 20 张，DSH 退出后清空。悬停缩略图可以加入输入框、标注或删除。',
        addToInput: '加入输入框', annotate: '标注', remove: '删除', permissionsTitle: '系统权限', diagnostics: '诊断', nativeReady: '原生组件运行中', nativeDown: '原生组件不可用', lastError: '最近错误', selfCheck: '运行自检', none: '无',
        capture: '捕获', cancel: '取消', pickerTitle: '选择要捕获的窗口', pickerHoverTitle: '捕获鼠标指向的窗口', pickerHint: '搜索应用或窗口标题', pickerHoverHint: '把鼠标移到目标窗口，高亮后单击。单击之前不会读取内容。', allWindows: '窗口', captureWindow: '捕获', noWindows: '没有可捕获的窗口', pickerFailed: '无法读取窗口列表',
        annotateTitle: '标注快照', blur: '模糊', rect: '矩形', arrow: '箭头', undo: '撤销', apply: '加入输入框', annotateHint: '模糊和图形会写进图片；原图仍保留在快照箱。',
        copied: '快照已复制', copyFailed: '复制快照失败', captureFailed: '捕获失败', busy: '正在捕获…',
        incompatible: '当前 DSH 版本缺少所需的图片草稿适配接口。', locked: '请等待输入框恢复可编辑状态。', unsupported: '当前模型不支持此图片类型。', tooMany: '输入框中的图片数量已达上限。', tooLarge: '快照超过图片大小限制。', retry: '重试', clearPending: '丢弃',
      },
    };
    const CSS = `
      .dsh-snap-btn{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;padding:0;border:0;border-radius:7px;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer}
      .dsh-snap-btn:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
      .dsh-snap-btn:focus-visible,.dsh-snap-primary:focus-visible,.dsh-snap-ghost:focus-visible,.dsh-snap-tab:focus-visible,.dsh-snap-card:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}
      .dsh-snap-btn:disabled{opacity:.45;cursor:default}
      .dsh-snap-settings{box-sizing:border-box;width:100%;max-width:720px;margin:0 auto;padding:20px 24px 0;color:var(--dsw-alias-label-primary)}
      .dsh-snap-title{margin:0;font-size:22px;line-height:1.3;font-weight:650;letter-spacing:-.4px}
      .dsh-snap-sub{margin:5px 0 18px;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:1.65}
      .dsh-snap-tabs{display:flex;gap:4px;padding:3px;border-radius:10px;background:var(--dsw-alias-bg-base);border:1px solid var(--dsw-alias-border-l1);margin-bottom:20px}
      .dsh-snap-tab{flex:1;border:0;border-radius:7px;background:transparent;color:var(--dsw-alias-label-secondary);padding:7px 10px;font:inherit;font-size:12px;font-weight:550;cursor:pointer}
      .dsh-snap-tab[aria-selected=true]{background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);box-shadow:0 1px 3px rgba(0,0,0,.08)}
      .dsh-snap-hero{display:flex;align-items:center;justify-content:space-between;gap:18px;padding:20px;border:1px solid var(--dsw-alias-border-l1);border-radius:16px;background:var(--dsw-alias-bg-layer-1);margin-bottom:16px}
      .dsh-snap-hero strong{display:block;font-size:15px;font-weight:600;margin-bottom:5px}.dsh-snap-hero p{margin:0;font-size:12px;line-height:1.65;color:var(--dsw-alias-label-secondary);max-width:320px}
      .dsh-snap-keys{display:flex;align-items:center;gap:6px;flex:none}.dsh-snap-key{display:flex;align-items:center;justify-content:center;min-width:36px;height:34px;padding:0 8px;border-radius:8px;border:1px solid var(--dsw-alias-border-l2);border-bottom-width:2px;background:var(--dsw-alias-bg-base);font:12px/1 ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--dsw-alias-label-primary)}
      .dsh-snap-list{border:1px solid var(--dsw-alias-border-l1);border-radius:14px;overflow:hidden;background:var(--dsw-alias-bg-layer-1);margin-bottom:16px}
      .dsh-snap-row{display:flex;align-items:center;justify-content:space-between;gap:18px;padding:14px 16px}.dsh-snap-row+.dsh-snap-row{border-top:1px solid var(--dsw-alias-border-l1)}
      .dsh-snap-label{display:block;font-size:13px;font-weight:550;line-height:1.5}.dsh-snap-hint{display:block;margin-top:3px;font-size:12px;line-height:1.55;color:var(--dsw-alias-label-secondary)}
      .dsh-snap-seg{display:flex;gap:2px;padding:2px;border-radius:8px;background:var(--dsw-alias-bg-base);border:1px solid var(--dsw-alias-border-l1);flex:none}
      .dsh-snap-seg button{border:0;border-radius:6px;background:transparent;color:var(--dsw-alias-label-secondary);padding:6px 9px;font:inherit;font-size:11px;cursor:pointer;white-space:nowrap}
      .dsh-snap-seg button[aria-pressed=true]{background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font-weight:550;box-shadow:0 0 0 1px var(--dsw-alias-border-l2)}
      .dsh-snap-select{max-width:190px;font:inherit;font-size:12px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;padding:7px 9px;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-base)}
      .dsh-snap-switch{position:relative;flex:none;width:36px;height:22px;padding:2.5px;border:0;border-radius:999px;cursor:pointer;background:var(--dsw-alias-state-idle-primary);transition:background .15s}
      .dsh-snap-switch[aria-checked=true]{background:var(--dsw-alias-brand-primary)}.dsh-snap-switch::after{content:'';display:block;height:17px;width:17px;border-radius:50%;background:var(--dsw-alias-bg-base);transition:transform .15s}.dsh-snap-switch[aria-checked=true]::after{transform:translateX(14px)}
      .dsh-snap-sect{display:flex;align-items:center;justify-content:space-between;margin:20px 2px 8px;font-size:12px;color:var(--dsw-alias-label-secondary)}.dsh-snap-sect strong{font-size:13px;font-weight:600;color:var(--dsw-alias-label-primary)}
      .dsh-snap-note{margin:10px 2px;font-size:11px;line-height:1.7;color:var(--dsw-alias-label-secondary)}
      .dsh-snap-foot{position:sticky;bottom:0;z-index:2;display:flex;align-items:center;justify-content:flex-end;gap:10px;margin-top:12px;padding:12px 0 16px;border-top:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-2)}
      .dsh-snap-primary{border:0;border-radius:9px;padding:9px 15px;font:inherit;font-size:13px;font-weight:550;background:var(--dsw-alias-brand-primary);color:var(--dsw-alias-bg-base);cursor:pointer}
      .dsh-snap-primary:disabled{opacity:.5;cursor:default}.dsh-snap-ghost{border:1px solid var(--dsw-alias-border-l1);border-radius:9px;padding:8px 12px;font:inherit;font-size:12px;background:transparent;color:var(--dsw-alias-label-primary);cursor:pointer}
      .dsh-snap-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
      .dsh-snap-card{min-width:0;padding:0;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;overflow:hidden;background:var(--dsw-alias-bg-layer-1);text-align:left;cursor:pointer}
      .dsh-snap-card img,.dsh-snap-thumb-empty{display:block;width:100%;aspect-ratio:16/10;object-fit:cover;background:var(--dsw-alias-bg-base)}
      .dsh-snap-thumb-empty{background:var(--dsw-alias-bg-layer-2)}
      .dsh-snap-card-body{padding:8px 9px 9px}.dsh-snap-card-app{display:flex;justify-content:space-between;gap:6px;font-size:11px;font-weight:550}.dsh-snap-card-app span:last-child{font:10px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--dsw-alias-label-secondary);flex:none}
      .dsh-snap-card-title{margin-top:2px;font-size:10px;line-height:1.45;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .dsh-snap-card-actions{display:flex;gap:4px;margin-top:6px;opacity:0}.dsh-snap-card:hover .dsh-snap-card-actions,.dsh-snap-card:focus-within .dsh-snap-card-actions{opacity:1}
      .dsh-snap-mini{border:0;background:transparent;padding:2px 3px;border-radius:4px;font:inherit;font-size:10px;color:var(--dsw-alias-label-secondary);cursor:pointer}.dsh-snap-mini:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
      .dsh-snap-empty{padding:34px 16px;text-align:center;border:1px dashed var(--dsw-alias-border-l2);border-radius:12px;color:var(--dsw-alias-label-secondary)}.dsh-snap-empty strong{display:block;font-size:13px;color:var(--dsw-alias-label-primary);margin-bottom:4px}.dsh-snap-empty span{font-size:12px}
      .dsh-snap-perm{display:flex;align-items:center;gap:10px;padding:13px 15px;font-size:12px}.dsh-snap-perm+.dsh-snap-perm{border-top:1px solid var(--dsw-alias-border-l1)}.dsh-snap-perm-name{flex:1;font-weight:550;font-size:13px}
      .dsh-snap-dot{width:7px;height:7px;border-radius:50%;background:var(--dsw-alias-state-idle-primary);flex:none}.dsh-snap-dot[data-ok=true]{background:var(--dsw-alias-state-success-primary)}
      .dsh-snap-link{border:0;background:transparent;color:var(--dsw-alias-brand-primary);font:inherit;font-size:11px;cursor:pointer;padding:2px}
      .dsh-snap-error{color:var(--dsw-alias-state-error-primary);font-size:12px;line-height:1.6;margin:10px 2px;overflow-wrap:anywhere}
      .dsh-snap-overlay{position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;padding:24px;background:color-mix(in srgb,var(--dsw-alias-label-primary) 26%,transparent);backdrop-filter:blur(4px)}
      .dsh-snap-modal{width:min(840px,100%);max-height:min(720px,calc(100vh - 48px));display:flex;flex-direction:column;border:1px solid var(--dsw-alias-border-l2);border-radius:16px;background:var(--dsw-alias-bg-layer-1);box-shadow:0 24px 80px rgba(0,0,0,.28);overflow:hidden;color:var(--dsw-alias-label-primary)}
      .dsh-snap-modal-head{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:16px 18px;border-bottom:1px solid var(--dsw-alias-border-l1)}
      .dsh-snap-modal-head h3{margin:0;font-size:15px;font-weight:600}.dsh-snap-modal-head p{margin:3px 0 0;font-size:11px;color:var(--dsw-alias-label-secondary)}
      .dsh-snap-search{display:flex;align-items:center;gap:8px;margin:12px 18px 0;padding:0 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:9px;background:var(--dsw-alias-bg-base)}
      .dsh-snap-search input{flex:1;border:0;outline:0;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;padding:9px 0}
      .dsh-snap-pick-body{overflow:auto;padding:12px 18px 16px}
      .dsh-snap-windows{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
      .dsh-snap-window{min-width:0;padding:0;border:2px solid transparent;border-radius:10px;overflow:hidden;background:var(--dsw-alias-bg-base);text-align:left;cursor:pointer}
      .dsh-snap-window[aria-selected=true]{border-color:var(--dsw-alias-brand-primary)}
      .dsh-snap-window img{display:block;width:100%;aspect-ratio:16/10;object-fit:cover;background:var(--dsw-alias-bg-overlay)}
      .dsh-snap-window-meta{padding:8px 9px}.dsh-snap-window-app{font-size:11px;font-weight:550}.dsh-snap-window-title{font-size:10px;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px}
      .dsh-snap-modal-foot{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 18px;border-top:1px solid var(--dsw-alias-border-l1)}
      .dsh-snap-foot-hint{font-size:11px;color:var(--dsw-alias-label-secondary)}
      .dsh-snap-hover-box{padding:40px 24px;text-align:center}.dsh-snap-hover-box strong{display:block;font-size:14px;margin-bottom:6px}.dsh-snap-hover-box p{margin:0 auto;max-width:420px;font-size:12px;line-height:1.7;color:var(--dsw-alias-label-secondary)}
      .dsh-snap-annotate{width:min(1080px,100%)}.dsh-snap-tools{display:flex;gap:4px;align-items:center;flex-wrap:wrap}
      .dsh-snap-tool{border:1px solid transparent;border-radius:7px;background:transparent;padding:5px 8px;font:inherit;font-size:11px;color:var(--dsw-alias-label-secondary);cursor:pointer}.dsh-snap-tool[aria-pressed=true]{border-color:var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary)}
      .dsh-snap-canvas-wrap{overflow:auto;padding:18px;background:var(--dsw-alias-bg-base);display:flex;justify-content:center}
      .dsh-snap-canvas{display:block;max-width:100%;max-height:58vh;border-radius:6px;box-shadow:0 2px 18px rgba(0,0,0,.16);cursor:crosshair;touch-action:none}
      .dsh-snap-toast{position:fixed;left:50%;bottom:28px;transform:translateX(-50%);z-index:10001;display:flex;align-items:center;gap:8px;padding:8px 12px;border-radius:9px;background:var(--dsw-alias-label-primary);color:var(--dsw-alias-bg-base);font-size:12px;box-shadow:0 10px 30px rgba(0,0,0,.24)}
      .dsh-snap-inline{position:absolute;left:12px;bottom:calc(100% + 8px);z-index:2;display:flex;align-items:center;gap:7px;max-width:calc(100% - 24px);padding:5px 9px;border-radius:8px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-overlay);font-size:11px;color:var(--dsw-alias-label-primary);box-shadow:0 4px 16px rgba(0,0,0,.12)}
      .dsh-snap-anchor{position:absolute;left:20px;top:14px;width:76px;height:58px;pointer-events:none;opacity:0}
      .dsh-snap-flight{position:fixed;left:0;top:0;z-index:9999;object-fit:contain;pointer-events:none;opacity:0;border-radius:10px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-overlay);box-shadow:0 16px 55px rgba(0,0,0,.28)}
      @media(max-width:640px){.dsh-snap-settings{padding:16px}.dsh-snap-row{gap:10px;padding:13px}.dsh-snap-seg button{padding:6px}.dsh-snap-grid,.dsh-snap-windows{grid-template-columns:repeat(2,minmax(0,1fr))}.dsh-snap-overlay{padding:0}.dsh-snap-modal{max-height:100vh;height:100%;border-radius:0;border:0}.dsh-snap-hero{align-items:flex-start}.dsh-snap-keys{transform:scale(.9);transform-origin:top right}.dsh-snap-hint{max-width:180px}}
      @media(prefers-reduced-motion:reduce){.dsh-snap-switch,.dsh-snap-switch::after{transition:none}}
    `;

    /** Compatibility boundary: DSH draft registry + public input actions. Never submits. */
    function insertSnapshotDraft(conversation, actions, sessionId, input, limits, snapshot, copy) {
      if (!conversation?.createDrafts || !conversation?.resolveDraftAttachments || !conversation?.releaseDraftAttachments || !actions?.addAttachments) throw new Error(copy.incompatible);
      if (!input || ['adjudicating', 'submitting'].includes(input.phase)) throw new Error(copy.locked);
      if (!limits) throw new Error(copy.unsupported);
      const bytes = Uint8Array.from(atob(snapshot.imageBase64), (char) => char.charCodeAt(0));
      const extension = snapshot.mediaType === 'image/jpeg' ? 'jpg' : snapshot.mediaType === 'image/webp' ? 'webp' : snapshot.mediaType === 'image/gif' ? 'gif' : 'png';
      const file = new File([bytes], `app-snapshot-${snapshot.id}.${extension}`, { type: snapshot.mediaType });
      const images = conversation.resolveDraftAttachments(input.attachmentIds || []).filter((item) => item.kind === 'image');
      if (!limits.mediaTypes.includes(file.type)) throw new Error(copy.unsupported);
      if (images.length + 1 > limits.maxImagesPerMessage) throw new Error(copy.tooMany);
      if (file.size > limits.maxImageBytes || images.reduce((sum, item) => sum + item.file.size, 0) + file.size > limits.maxMessageImageBytes) throw new Error(copy.tooLarge);
      const drafts = conversation.createDrafts(sessionId, [file]);
      let added = false;
      try {
        added = actions.addAttachments(drafts.map((item) => item.id));
        if (!added) throw new Error(copy.locked);
      } catch (error) {
        if (added) for (const item of drafts) actions.removeAttachment(item.id);
        conversation.releaseDraftAttachments(drafts);
        throw error;
      }
      return drafts.map((item) => item.id);
    }

    function apply(ctx) {
      const { slots, locale } = ctx;
      const connection = ctx.get('connection');
      const conversation = ctx.get('conversation');
      let state = { status: null, settings: null, snapshot: null, flight: null, picker: null, annotate: null, history: null, error: '', notice: '', busy: false, tab: 'capture' };
      const listeners = new Set();
      const processed = new Set();
      const awaitingAck = new Set();
      const composers = new Map();
      const lifetime = new AbortController();
      let disposed = false;
      let timer;
      let noticeTimer;
      let polling = false;
      let pollingSince = 0;
      let ticks = 0;
      let lastErrorAt = 0;
      let flightSequence = 0;
      let activeFlight = null;
      let lastPickerAt = 0;
      const update = (patch) => { if (disposed) return; state = { ...state, ...patch }; for (const notify of listeners) notify(); };
      const call = async (endpoint, payload = {}) => {
        const result = await connection.rpc.call('/api', `app-snapshot/${endpoint}`, payload, lifetime.signal);
        if (!result?.ok) throw new Error(result?.error?.message || 'Snapshot request failed.');
        return result.value;
      };
      ctx.effect(() => {
        const disposers = ['en', 'zh', 'zh-CN'].map((id) => locale.register('app-snapshot', id, DICTS[id === 'en' ? 'en' : 'zh']));
        return () => disposers.forEach((dispose) => dispose());
      });
      const translate = locale.bind('app-snapshot');
      const copy = () => Object.fromEntries(Object.keys(DICTS.en).map((key) => [key, translate(key)]));
      const fail = (failure) => update({ error: String(failure?.message || failure), busy: false });
      const toast = (notice) => { update({ notice }); clearTimeout(noticeTimer); noticeTimer = setTimeout(() => update({ notice: '' }), 2600); };
      const remember = (id) => { processed.add(id); if (processed.size > 80) processed.delete(processed.values().next().value); };
      const maybeError = (value) => {
        if (!value?.lastErrorAt || value.lastErrorAt === lastErrorAt) return;
        lastErrorAt = value.lastErrorAt;
        toast(value.lastError?.message || copy().captureFailed);
      };
      const maybePicker = (value) => {
        if (!value?.pickerRequestedAt || value.pickerRequestedAt === lastPickerAt) return;
        lastPickerAt = value.pickerRequestedAt;
        void call('picker-ack').catch(() => {});
        void openPicker();
      };
      const refresh = async () => {
        try {
          const status = await call('status');
          if (disposed) return;
          update({ status, settings: status.settings });
          maybePicker(status);
        } catch (failure) { fail(failure); }
      };
      const acknowledge = async (id) => {
        awaitingAck.delete(id);
        if (String(id).startsWith('local-')) return;
        try { await call('consume', { id }); } catch { /* already consumed */ }
      };
      const imageData = (snapshot) => `data:${snapshot.mediaType};base64,${snapshot.imageBase64}`;
      const blankComposer = () => [...composers.values()].find((item) => !item.blocked && item.limits) || [...composers.values()][0] || null;
      const copySnapshot = async (snapshot) => {
        const blob = await (await fetch(imageData(snapshot))).blob();
        if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') throw new Error(copy().copyFailed);
        await navigator.clipboard.write([new ClipboardItem({ [snapshot.mediaType]: blob })]);
      };
      const handleIncoming = (snapshot, options = {}) => {
        if (!snapshot) return;
        if (!options.forceInsert && processed.has(snapshot.id)) return;
        remember(snapshot.id);
        const settings = state.settings || state.status?.settings || {};
        if (!options.forceInsert && settings.afterCapture === 'annotate') {
          update({ annotate: { snapshot }, snapshot: null, error: '' });
          void acknowledge(snapshot.id);
          return;
        }
        if (!options.forceInsert && settings.afterCapture === 'copy') {
          void copySnapshot(snapshot).then(() => { toast(copy().copied); void acknowledge(snapshot.id); })
            .catch((failure) => { fail(failure); update({ snapshot }); });
          return;
        }
        update({ snapshot, error: '' });
      };
      const poll = async () => {
        if (disposed) return;
        if (polling && Date.now() - pollingSince < 4000) return;
        polling = true; pollingSince = Date.now();
        try {
          for (const id of [...awaitingAck]) await acknowledge(id);
          const latest = await call('latest');
          if (disposed) return;
          maybePicker(latest);
          maybeError(latest);
          if (latest.snapshot && !processed.has(latest.snapshot.id)) handleIncoming(latest.snapshot);
          ticks += 1;
          if (ticks % 32 === 0) await refresh();
        } catch (failure) { fail(failure); }
        finally { polling = false; }
      };
      const triggerCapture = async (mode) => {
        if (state.busy) return;
        const selected = mode || state.settings?.captureMode || 'front';
        update({ busy: true, error: '' });
        try {
          if (selected === 'picker') { update({ busy: false }); await openPicker(); return; }
          const snapshot = await call('capture', { mode: selected === 'hover' ? 'hover' : 'front' });
          update({ busy: false });
          if (snapshot?.id) handleIncoming(snapshot);
        } catch (failure) { fail(failure); }
      };
      const openPicker = async () => {
        update({ picker: { windows: [], loading: true, selected: null, query: '', error: '' }, error: '' });
        try {
          const value = await call('windows');
          if (disposed) return;
          update({ picker: { ...state.picker, windows: value.windows || [], loading: false } });
        } catch (failure) {
          if (disposed) return;
          update({ picker: { ...state.picker, loading: false, error: String(failure?.message || failure) } });
        }
      };
      const captureWindow = async (windowId) => {
        update({ picker: null, busy: true, error: '' });
        try {
          const snapshot = await call('capture-window', { windowId });
          update({ busy: false });
          if (snapshot?.id) handleIncoming(snapshot);
        } catch (failure) { fail(failure); }
      };
      const saveSettings = async (form) => {
        update({ busy: true, error: '' });
        try {
          const value = await call('configure', { settings: { ...form, includeText: false, ocr: false } });
          update({ busy: false, settings: value.settings || form, status: { ...(state.status || {}), settings: value.settings || form } });
          toast(copy().saved);
        } catch (failure) { fail(failure); }
      };
      const loadHistory = async () => {
        try { const value = await call('history'); if (!disposed) update({ history: value.items || [] }); } catch (failure) { fail(failure); }
      };
      const useSnapshot = async (id) => {
        try {
          const value = await call('history-get', { id });
          update({ tab: 'capture' });
          handleIncoming(value.snapshot, { forceInsert: true });
        } catch (failure) { fail(failure); }
      };
      const annotateHistory = async (id) => {
        try { const value = await call('history-get', { id }); update({ annotate: { snapshot: value.snapshot }, tab: 'capture' }); } catch (failure) { fail(failure); }
      };
      const removeHistory = async (id) => {
        try { await call('forget', { id }); await loadHistory(); } catch (failure) { fail(failure); }
      };
      const clearHistory = async () => {
        try { await call('clear-history'); await loadHistory(); } catch (failure) { fail(failure); }
      };

      function useStore() {
        const [, rerender] = React.useState(0);
        React.useEffect(() => {
          const notify = () => rerender((count) => count + 1);
          listeners.add(notify);
          const unlocale = locale.subscribe(notify);
          return () => { listeners.delete(notify); unlocale(); };
        }, []);
        return state;
      }
      const icon = (kind, size = 18) => h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
        kind === 'camera' ? h(React.Fragment, null, h('path', { d: 'M4 8h3l2-3h6l2 3h3v11H4z' }), h('circle', { cx: 12, cy: 13, r: 3.2 }))
          : kind === 'check' ? h('path', { d: 'm5 12 4 4L19 6' })
            : kind === 'history' ? h(React.Fragment, null, h('circle', { cx: 12, cy: 12, r: 8 }), h('path', { d: 'M12 8v4l3 2' }))
              : kind === 'shield' ? h('path', { d: 'M12 3 20 6v5c0 5-5 8-8 10-3-2-8-5-8-10V6z' })
                : kind === 'search' ? h(React.Fragment, null, h('circle', { cx: 11, cy: 11, r: 6 }), h('path', { d: 'm16 16 4 4' }))
                  : h(React.Fragment, null, h('rect', { x: 3, y: 5, width: 18, height: 14, rx: 3 }), h('path', { d: 'M3 9h18' })));

      function ShutterFlight() {
        const current = useStore();
        const { flight } = current;
        const image = React.useRef(null);
        React.useEffect(() => {
          if (!flight || !image.current) return;
          const element = image.current;
          const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          const pendingNative = Math.min(1500, Math.max(0, (flight.snapshot.feedbackEndsAt || 0) - Date.now()));
          let safety;
          const wait = setTimeout(() => {
            if (activeFlight !== flight.token || disposed) return;
            const target = flight.anchor.getBoundingClientRect();
            if (!target.width || !target.height || document.visibilityState !== 'visible') { flight.done(false); return; }
            const ratio = flight.snapshot.width / flight.snapshot.height;
            const width = Math.min(340, window.innerWidth * .52, 220 * ratio);
            const height = width / ratio;
            const x = (window.innerWidth - width) / 2;
            const y = (window.innerHeight - height) / 2;
            const endX = target.left + Math.min(target.width, 90) / 2 - width / 2;
            const endY = target.top + Math.min(target.height, 72) / 2 - height / 2;
            const transform = (tx, ty, scale) => `translate(${tx}px,${ty}px) scale(${scale})`;
            element.style.width = `${width}px`; element.style.height = `${height}px`;
            const frames = reduced ? [{ opacity: 0 }, { opacity: 1, offset: .3 }, { opacity: 0 }] : [
              { opacity: 0, transform: transform(x, y, 1.08), offset: 0 },
              { opacity: 1, transform: transform(x, y, 1), offset: .16 },
              { opacity: 1, transform: transform(x, y, 1), offset: .4 },
              { opacity: .95, transform: transform(endX, endY, Math.min(72 / width, 56 / height)), offset: .9 },
              { opacity: 0, transform: transform(endX, endY, .12) },
            ];
            element.style.transform = transform(x, y, 1);
            if (typeof element.animate !== 'function') { flight.done(true); return; }
            const animation = element.animate(frames, { duration: reduced ? 110 : 520, easing: 'cubic-bezier(.2,.75,.25,1)', fill: 'both' });
            flight.animation = animation;
            safety = setTimeout(() => { if (activeFlight === flight.token && !disposed) flight.done(true); }, 1800);
            animation.finished.then(() => { if (activeFlight === flight.token && !disposed) flight.done(true); }).catch(() => { if (activeFlight === flight.token && !disposed) flight.done(true); });
          }, pendingNative);
          return () => { clearTimeout(wait); clearTimeout(safety); flight.animation?.cancel(); };
        }, [flight?.token]);
        if (!flight) return null;
        return h('img', { ref: image, className: 'dsh-snap-flight', alt: '', 'aria-hidden': true, src: imageData(flight.snapshot) });
      }

      function DraftReceiver(props) {
        const current = useStore();
        const text = copy();
        const { sessionId, inputActions, useInput, useSession, useProjection, usePanelInfo } = props;
        const anchor = React.useRef(null);
        const latest = React.useRef(null);
        const ownedFlight = React.useRef(null);
        const [focused, setFocused] = React.useState(() => document.visibilityState === 'visible');
        React.useEffect(() => {
          const changed = () => setFocused(document.visibilityState === 'visible');
          window.addEventListener('focus', changed); window.addEventListener('blur', changed); document.addEventListener('visibilitychange', changed);
          return () => { window.removeEventListener('focus', changed); window.removeEventListener('blur', changed); document.removeEventListener('visibilitychange', changed); };
        }, []);
        const input = useInput((value) => value);
        const session = useSession((value) => value);
        const limits = useProjection('imageLimits');
        const visible = usePanelInfo((info) => info.activePanelId === null);
        const blocked = !focused || !visible || session.removed || session.openState !== 'open' || (session.subagent != null && (session.subagent.address?.mode !== 'continuable' || session.subagent.parentAvailable !== true)) || ['adjudicating', 'submitting'].includes(input?.phase);
        latest.current = { input, inputActions, sessionId, limits, blocked, text };
        React.useEffect(() => {
          composers.set(sessionId, { sessionId, inputActions, limits, blocked });
          return () => { composers.delete(sessionId); };
        }, [sessionId, blocked, limits]);
        const commit = (snapshot) => {
          const fresh = latest.current;
          if (disposed || !fresh.sessionId || state.snapshot?.id !== snapshot.id) return;
          if (fresh.blocked || !fresh.limits) return;
          try {
            insertSnapshotDraft(conversation, fresh.inputActions, fresh.sessionId, fresh.input, fresh.limits, snapshot, fresh.text);
            remember(snapshot.id);
            awaitingAck.add(snapshot.id);
            update({ snapshot: null, error: '' });
            toast(fresh.text.saved);
            void call('delivery', { state: 'inserted', id: snapshot.id }).catch(() => {});
            void acknowledge(snapshot.id);
          } catch (failure) {
            update({ error: String(failure?.message || failure) });
            void call('delivery', { state: 'failed', id: snapshot.id, reason: String(failure?.message || failure).slice(0, 500) }).catch(() => {});
          }
        };
        const cancelFlight = () => { if (ownedFlight.current && activeFlight === ownedFlight.current) { state.flight?.animation?.cancel(); activeFlight = null; update({ flight: null }); } ownedFlight.current = null; };
        const stage = () => {
          const snapshot = state.snapshot;
          if (!snapshot || activeFlight) return;
          if (blocked || !limits || !anchor.current) return;
          const token = ++flightSequence;
          activeFlight = token; ownedFlight.current = token;
          const guard = setTimeout(() => {
            if (activeFlight !== token || disposed || state.snapshot?.id !== snapshot.id) return;
            activeFlight = null; ownedFlight.current = null; update({ flight: null });
            commit(snapshot);
          }, 2600);
          update({ flight: { token, snapshot, anchor: anchor.current, done(success) { if (activeFlight !== token) return; clearTimeout(guard); activeFlight = null; ownedFlight.current = null; update({ flight: null }); if (success) commit(snapshot); } } });
        };
        const stageRef = React.useRef(stage); stageRef.current = stage;
        React.useEffect(() => { if (blocked) cancelFlight(); else stage(); }, [current.snapshot?.id, input?.phase, sessionId, blocked, limits]);
        React.useEffect(() => {
          const retry = setInterval(() => { if (!disposed && state.snapshot && !activeFlight) stageRef.current(); }, 1000);
          return () => clearInterval(retry);
        }, []);
        const discard = () => { const id = state.snapshot?.id; cancelFlight(); update({ snapshot: null, error: '' }); if (id) void acknowledge(id); };
        return h(React.Fragment, null, h('span', { ref: anchor, className: 'dsh-snap-anchor', 'aria-hidden': true }),
          (current.error || current.notice) && h('div', { className: 'dsh-snap-inline' },
            current.error ? h(React.Fragment, null, h('span', { className: 'dsh-snap-error', role: 'alert' }, current.error), current.snapshot && h('button', { type: 'button', className: 'dsh-snap-ghost', onClick: () => { update({ error: '' }); stage(); } }, text.retry), current.snapshot && h('button', { type: 'button', className: 'dsh-snap-ghost', onClick: discard }, text.clearPending))
              : h('span', { role: 'status' }, h('span', { 'aria-hidden': true }, '✓ '), current.notice)));
      }

      function Picker() {
        const current = useStore();
        const text = copy();
        const picker = current.picker;
        const [query, setQuery] = React.useState('');
        const [selected, setSelected] = React.useState(null);
        const search = React.useRef(null);
        React.useEffect(() => { if (picker) { setQuery(''); setSelected(null); setTimeout(() => search.current?.focus(), 20); } }, [picker?.mode]);
        React.useEffect(() => {
          if (!picker) return;
          const key = (event) => { if (event.key === 'Escape') update({ picker: null }); };
          document.addEventListener('keydown', key);
          return () => document.removeEventListener('keydown', key);
        }, [picker]);
        if (!picker) return null;
        const windows = (picker.windows || []).filter((item) => `${item.appName} ${item.title}`.toLowerCase().includes(query.trim().toLowerCase()));
        return h('div', { className: 'dsh-snap-overlay', role: 'dialog', 'aria-modal': true, 'aria-label': text.pickerTitle, onMouseDown: (event) => { if (event.target === event.currentTarget) update({ picker: null }); } },
          h('div', { className: 'dsh-snap-modal' },
            h('div', { className: 'dsh-snap-modal-head' }, h('div', null, h('h3', null, text.pickerTitle), h('p', null, text.pickerHint)), h('button', { type: 'button', className: 'dsh-snap-btn', 'aria-label': text.close, onClick: () => update({ picker: null }) }, '✕')),
            h('label', { className: 'dsh-snap-search' }, icon('search', 15), h('input', { ref: search, value: query, placeholder: text.pickerHint, onChange: (event) => setQuery(event.target.value), onKeyDown: (event) => { if (event.key === 'Enter' && selected) void captureWindow(selected); } })),
            h('div', { className: 'dsh-snap-pick-body' },
              picker.loading ? h('div', { className: 'dsh-snap-empty' }, h('strong', null, text.busy))
                : picker.error ? h('div', { className: 'dsh-snap-empty' }, h('strong', null, text.pickerFailed), h('span', null, picker.error))
                  : !windows.length ? h('div', { className: 'dsh-snap-empty' }, h('strong', null, text.noWindows))
                    : h('div', { className: 'dsh-snap-windows' }, windows.map((item) => h('button', {
                      type: 'button', className: 'dsh-snap-window', key: item.id, 'aria-selected': selected === item.id,
                      onClick: () => setSelected(item.id), onDoubleClick: () => void captureWindow(item.id),
                    }, h('img', { src: `data:${item.thumbnailMediaType || 'image/png'};base64,${item.thumbnailBase64}`, alt: '' }), h('span', { className: 'dsh-snap-window-meta' }, h('span', { className: 'dsh-snap-window-app' }, item.appName), h('span', { className: 'dsh-snap-window-title' }, item.title || `${item.width}×${item.height}`)))))),
            h('div', { className: 'dsh-snap-modal-foot' }, h('span', { className: 'dsh-snap-foot-hint' }, text.pickerHint), h('div', { style: { display: 'flex', gap: 8 } },
              h('button', { type: 'button', className: 'dsh-snap-ghost', onClick: () => update({ picker: null }) }, text.cancel),
              h('button', { type: 'button', className: 'dsh-snap-primary', disabled: !selected, onClick: () => void captureWindow(selected) }, text.captureWindow)))));
      }

      function Annotate() {
        const current = useStore();
        const text = copy();
        const session = current.annotate;
        const canvas = React.useRef(null);
        const imageRef = React.useRef(null);
        const [tool, setTool] = React.useState('blur');
        const [ops, setOps] = React.useState([]);
        const drag = React.useRef(null);
        const [ready, setReady] = React.useState(false);
        React.useEffect(() => {
          if (!session) return;
          setOps([]); setReady(false);
          const image = new Image();
          image.onload = () => { imageRef.current = image; const node = canvas.current; if (!node) return; node.width = image.naturalWidth; node.height = image.naturalHeight; setReady(true); };
          image.src = imageData(session.snapshot);
        }, [session?.snapshot?.id]);
        const render = React.useCallback(() => {
          const node = canvas.current, image = imageRef.current;
          if (!node || !image) return;
          const context = node.getContext('2d');
          context.clearRect(0, 0, node.width, node.height);
          context.drawImage(image, 0, 0);
          for (const op of ops) {
            context.save();
            if (op.tool === 'blur') {
              context.beginPath(); context.rect(op.x, op.y, op.w, op.h); context.clip();
              context.filter = 'blur(12px)'; context.drawImage(image, 0, 0); context.filter = 'none';
              context.fillStyle = 'rgba(255,255,255,.28)'; context.fillRect(op.x, op.y, op.w, op.h);
            } else if (op.tool === 'rect') {
              context.strokeStyle = '#E03131'; context.lineWidth = Math.max(3, node.width / 400); context.strokeRect(op.x, op.y, op.w, op.h);
            } else {
              context.strokeStyle = '#E03131'; context.fillStyle = '#E03131'; context.lineWidth = Math.max(3, node.width / 400);
              context.beginPath(); context.moveTo(op.x, op.y); context.lineTo(op.x + op.w, op.y + op.h); context.stroke();
              const angle = Math.atan2(op.h, op.w); const head = Math.max(12, node.width / 80);
              context.beginPath(); context.moveTo(op.x + op.w, op.y + op.h);
              context.lineTo(op.x + op.w - head * Math.cos(angle - .45), op.y + op.h - head * Math.sin(angle - .45));
              context.moveTo(op.x + op.w, op.y + op.h);
              context.lineTo(op.x + op.w - head * Math.cos(angle + .45), op.y + op.h - head * Math.sin(angle + .45)); context.stroke();
            }
            context.restore();
          }
        }, [ops]);
        React.useEffect(() => { if (ready) render(); }, [ready, ops, render]);
        if (!session) return null;
        const point = (event) => {
          const rect = canvas.current.getBoundingClientRect();
          return { x: (event.clientX - rect.left) * canvas.current.width / rect.width, y: (event.clientY - rect.top) * canvas.current.height / rect.height };
        };
        const down = (event) => { const p = point(event); drag.current = { x: p.x, y: p.y, tool }; event.currentTarget.setPointerCapture?.(event.pointerId); };
        const up = (event) => {
          const start = drag.current; drag.current = null; if (!start) return;
          const p = point(event); const w = p.x - start.x, h = p.y - start.y;
          if (Math.abs(w) < 4 || Math.abs(h) < 4) return;
          setOps((old) => [...old, { tool: start.tool, x: Math.min(start.x, p.x), y: Math.min(start.y, p.y), w: Math.abs(w), h: Math.abs(h), x2: p.x, y2: p.y, sx: start.x, sy: start.y }]);
        };
        const apply = () => {
          const node = canvas.current;
          const data = node.toDataURL('image/png').split(',')[1];
          const snapshot = { ...session.snapshot, id: `local-${Date.now()}`, imageBase64: data, thumbnailBase64: data, width: node.width, height: node.height, mediaType: 'image/png', local: true };
          update({ annotate: null, tab: 'capture' });
          handleIncoming(snapshot, { forceInsert: true });
        };
        return h('div', { className: 'dsh-snap-overlay', role: 'dialog', 'aria-modal': true, 'aria-label': text.annotateTitle },
          h('div', { className: 'dsh-snap-modal dsh-snap-annotate' },
            h('div', { className: 'dsh-snap-modal-head' }, h('div', null, h('h3', null, text.annotateTitle), h('p', null, text.annotateHint)),
              h('div', { className: 'dsh-snap-tools' },
                ['blur', 'rect', 'arrow'].map((kind) => h('button', { key: kind, type: 'button', className: 'dsh-snap-tool', 'aria-pressed': tool === kind, onClick: () => setTool(kind) }, text[kind])),
                h('button', { type: 'button', className: 'dsh-snap-tool', disabled: !ops.length, onClick: () => setOps((old) => old.slice(0, -1)) }, text.undo),
                h('button', { type: 'button', className: 'dsh-snap-btn', 'aria-label': text.close, onClick: () => update({ annotate: null }) }, '✕'))),
            h('div', { className: 'dsh-snap-canvas-wrap' }, h('canvas', { ref: canvas, className: 'dsh-snap-canvas', onPointerDown: down, onPointerUp: up })),
            h('div', { className: 'dsh-snap-modal-foot' }, h('span', { className: 'dsh-snap-foot-hint' }, text.annotateHint), h('div', { style: { display: 'flex', gap: 8 } },
              h('button', { type: 'button', className: 'dsh-snap-ghost', onClick: () => update({ annotate: null }) }, text.cancel),
              h('button', { type: 'button', className: 'dsh-snap-primary', onClick: apply }, text.apply)))));
      }

      function CaptureTab() {
        const current = useStore();
        const text = copy();
        const [form, setForm] = React.useState(null);
        const [saved, setSaved] = React.useState(false);
        React.useEffect(() => { if (current.settings) setForm(current.settings); }, [JSON.stringify(current.settings)]);
        if (!form) return h('div', { className: 'dsh-snap-empty' }, h('strong', null, text.busy));
        const change = (key, value) => { setSaved(false); setForm((old) => ({ ...old, [key]: value })); };
        const keycaps = form.shortcut === 'double-command' ? ['⌘', '⌘'] : form.shortcut === 'cmd-shift-s' ? ['⌘', '⇧', 'S'] : [];
        const row = (label, hint, control) => h('div', { className: 'dsh-snap-row', key: label },
          h('div', null, h('span', { className: 'dsh-snap-label' }, label), hint && h('span', { className: 'dsh-snap-hint' }, hint)), control);
        const segment = (name, value, options) => h('div', { className: 'dsh-snap-seg', role: 'group', 'aria-label': name },
          options.map(([key, label]) => h('button', { key, type: 'button', 'aria-pressed': value === key, onClick: () => change(name === text.captureMode ? 'captureMode' : 'afterCapture', key) }, label)));
        const captureRows = [
          row(text.shortcut, form.shortcut === 'double-command' ? text.both : text.heroHint,
            h('select', { className: 'dsh-snap-select', value: form.shortcut, onChange: (event) => change('shortcut', event.target.value) },
              h('option', { value: 'double-command' }, text.both), h('option', { value: 'cmd-shift-s' }, '⌘⇧S'), h('option', { value: 'off' }, text.off))),
          row(text.captureMode, text[`mode${form.captureMode[0].toUpperCase()}${form.captureMode.slice(1)}Hint`],
            segment(text.captureMode, form.captureMode, [['front', text.modeFront], ['picker', text.modePicker], ['hover', text.modeHover]])),
          row(text.afterCapture, null,
            segment(text.afterCapture, form.afterCapture, [['insert', text.afterInsert], ['annotate', text.afterAnnotate], ['copy', text.afterCopy]])),
        ];
        const feedbackRows = [
          row(text.sound, text.soundHint, h('button', { type: 'button', className: 'dsh-snap-switch', role: 'switch', 'aria-checked': form.sound, 'aria-label': text.sound, onClick: () => change('sound', !form.sound) })),
          row(text.reduceMotion, text.reduceMotionHint, h('button', { type: 'button', className: 'dsh-snap-switch', role: 'switch', 'aria-checked': form.reduceMotion === true, 'aria-label': text.reduceMotion, onClick: () => change('reduceMotion', form.reduceMotion !== true) })),
        ];
        const hero = h('div', { className: 'dsh-snap-hero' },
          h('div', null, h('strong', null, text.heroTitle), h('p', null, text.heroHint),
            h('div', { style: { display: 'flex', gap: 10, marginTop: 10 } },
              h('button', { type: 'button', className: 'dsh-snap-link', onClick: () => void triggerCapture(form.captureMode) }, text.tryIt))),
          h('div', { className: 'dsh-snap-keys' }, keycaps.length ? keycaps.map((key, index) => h('span', { className: 'dsh-snap-key', key: index }, key)) : h('span', { className: 'dsh-snap-hint' }, text.off)));
        const footer = h('div', { className: 'dsh-snap-foot' },
          saved && h('span', { className: 'dsh-snap-hint' }, text.saved),
          h('button', { type: 'button', className: 'dsh-snap-primary', disabled: current.busy, onClick: () => { setSaved(true); void saveSettings(form); } }, current.busy ? text.saving : text.save));
        return h(React.Fragment, null, hero, h('div', { className: 'dsh-snap-list' }, captureRows), h('div', { className: 'dsh-snap-sect' }, h('strong', null, text.feedback)), h('div', { className: 'dsh-snap-list' }, feedbackRows), footer);
      }

      function HistoryTab() {
        const current = useStore();
        const text = copy();
        const [confirm, setConfirm] = React.useState(false);
        React.useEffect(() => { void loadHistory(); }, []);
        const items = current.history || [];
        return h(React.Fragment, null,
          h('div', { className: 'dsh-snap-sect' }, h('strong', null, text.history), h('span', null, `${items.length} · ${text.historyMeta} `, items.length > 0 && h('button', { type: 'button', className: 'dsh-snap-link', onClick: () => { if (confirm) { setConfirm(false); void clearHistory(); } else { setConfirm(true); setTimeout(() => setConfirm(false), 3000); } } }, confirm ? text.clearConfirm : text.clear))),
          items.length ? h('div', { className: 'dsh-snap-grid' }, items.map((item) => h('div', { className: 'dsh-snap-card', key: item.id },
            item.thumbnailBase64 ? h('img', { src: `data:${item.thumbnailMediaType || 'image/png'};base64,${item.thumbnailBase64}`, alt: '' }) : h('div', { className: 'dsh-snap-thumb-empty', 'aria-hidden': true }),
            h('div', { className: 'dsh-snap-card-body' }, h('div', { className: 'dsh-snap-card-app' }, h('span', null, item.appName), h('span', null, new Date(item.capturedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))), h('div', { className: 'dsh-snap-card-title' }, item.windowTitle || `${item.width}×${item.height}`),
              h('div', { className: 'dsh-snap-card-actions' }, h('button', { type: 'button', className: 'dsh-snap-mini', onClick: () => void useSnapshot(item.id) }, text.addToInput), h('button', { type: 'button', className: 'dsh-snap-mini', onClick: () => void annotateHistory(item.id) }, text.annotate), h('button', { type: 'button', className: 'dsh-snap-mini', onClick: () => void removeHistory(item.id) }, text.remove))))))
            : h('div', { className: 'dsh-snap-empty' }, h('strong', null, text.historyEmpty), h('span', null, text.historyEmptyHint)),
          h('p', { className: 'dsh-snap-note' }, text.historyNote));
      }

      function PermissionsTab() {
        const current = useStore();
        const text = copy();
        React.useEffect(() => { void refresh(); }, []);
        const native = current.status?.native || {};
        const row = (kind, title, granted) => h('div', { className: 'dsh-snap-perm', key: kind },
          h('span', { className: 'dsh-snap-dot', 'data-ok': !!granted }), h('span', { className: 'dsh-snap-perm-name' }, title),
          h('span', { className: 'dsh-snap-hint' }, granted ? text.granted : text.denied),
          !granted && h('button', { type: 'button', className: 'dsh-snap-link', onClick: () => void call('permissions', { kind }).then(refresh).catch(fail) }, text.authorize));
        return h(React.Fragment, null,
          h('div', { className: 'dsh-snap-sect' }, h('strong', null, text.permissionsTitle), h('button', { type: 'button', className: 'dsh-snap-link', onClick: () => void refresh() }, text.refresh)),
          h('div', { className: 'dsh-snap-list' }, row('screen', text.screen, native.screenPermission), row('accessibility', text.accessibility, native.accessibilityPermission)),
          h('p', { className: 'dsh-snap-note' }, text.permissionHint),
          h('p', { className: 'dsh-snap-note' }, text.permissionWhy),
          h('div', { className: 'dsh-snap-sect' }, h('strong', null, text.diagnostics)),
          h('div', { className: 'dsh-snap-list' },
            h('div', { className: 'dsh-snap-row' }, h('div', null, h('span', { className: 'dsh-snap-label' }, current.status?.ready ? text.nativeReady : text.nativeDown), h('span', { className: 'dsh-snap-hint' }, current.status?.lastError || text.none)), h('button', { type: 'button', className: 'dsh-snap-ghost', onClick: () => void refresh() }, text.selfCheck))),
          current.error && h('p', { className: 'dsh-snap-error', role: 'alert' }, current.error));
      }

      class SectionBoundary extends React.Component {
        constructor(props) { super(props); this.state = { error: null }; }
        static getDerivedStateFromError(error) { return { error }; }
        componentDidCatch(error) { console.error('[app-snapshot]', error); }
        render() {
          if (!this.state.error) return this.props.children;
          return h('div', { className: 'dsh-snap-error', role: 'alert' }, String(this.state.error?.message || this.state.error));
        }
      }
      function SafeSettings(props) { return h(SectionBoundary, null, h(Settings, props)); }

      function Settings({ close }) {
        const current = useStore();
        const text = copy();
        const tab = current.tab || 'capture';
        return h(React.Fragment, null, h('style', null, CSS), h('section', { className: 'dsh-snap-settings' },
          h('h2', { className: 'dsh-snap-title' }, text.title), h('p', { className: 'dsh-snap-sub' }, text.description),
          h('div', { className: 'dsh-snap-tabs', role: 'tablist' }, [['capture', text.captureTab], ['history', text.historyTab], ['permissions', text.permissionsTab]].map(([value, label]) => h('button', { key: value, type: 'button', role: 'tab', className: 'dsh-snap-tab', 'aria-selected': tab === value, onClick: () => update({ tab: value }) }, label))),
          tab === 'capture' ? h(CaptureTab) : tab === 'history' ? h(HistoryTab) : h(PermissionsTab),
          current.error && h('p', { className: 'dsh-snap-error', role: 'alert' }, current.error)));
      }

      function Overlay() {
        const current = useStore();
        const text = copy();
        return h(React.Fragment, null, h('style', null, CSS), h(Picker), h(Annotate), current.notice && h('div', { className: 'dsh-snap-toast', role: 'status' }, current.notice));
      }

      ctx.effect(() => {
        void refresh();
        timer = setInterval(() => void poll(), 250);
        return () => { disposed = true; lifetime.abort(); clearInterval(timer); clearTimeout(noticeTimer); state.flight?.animation?.cancel(); activeFlight = null; };
      });
      ctx.effect(() => slots.inject('conversation.input.overlay', () => slots.register({ name: 'conversation.input.overlay', id: 'app-snapshot-receiver', order: 8 }, DraftReceiver)));
      ctx.effect(() => slots.inject('shell.overlay', () => slots.register({ name: 'shell.overlay', id: 'app-snapshot-flight', order: 80 }, ShutterFlight)));
      ctx.effect(() => slots.inject('shell.overlay', () => slots.register({ name: 'shell.overlay', id: 'app-snapshot-overlay', order: 81 }, Overlay)));
      ctx.effect(() => slots.inject('settings.section', () => slots.register({ name: 'settings.section', id: 'app-snapshot-settings', order: 25, label: () => translate('title') }, SafeSettings)));
    }
    return { inject: ['slots', 'connection', 'locale', 'conversation'], apply, insertSnapshotDraft };
  },
});
