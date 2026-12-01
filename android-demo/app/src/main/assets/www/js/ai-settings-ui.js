(function (global) {
  "use strict";

  function createSettingsUi(providers, configStore, options) {
    var {
      tr, isEnglishLocale, confirmAction, syncCustomSelects,
      openModal, closeModal, onConfigChange, onContextWindowChange
    } = options;
    var settingsDraft = null;
    var keyVisible = false;
    var byId = document.getElementById.bind(document);
    var els = {
      settingsModal: byId("aiSettingsModal"),
      settingsCloseBtn: byId("aiSettingsCloseBtn"),
      profileList: byId("aiProfileList"),
      newProfileBtn: byId("aiNewProfileBtn"),
      profileDeleteBtn: byId("aiProfileDeleteBtn"),
      presetRow: byId("aiPresetRow"),
      profileName: byId("aiProfileName"),
      profileFormat: byId("aiProfileFormat"),
      profileBaseUrl: byId("aiProfileBaseUrl"),
      profileApiKey: byId("aiProfileApiKey"),
      toggleKeyBtn: byId("aiToggleKeyVisibilityBtn"),
      profileModel: byId("aiProfileModel"),
      vertexGroup: byId("aiVertexGroup"),
      profileVertexProject: byId("aiProfileVertexProject"),
      profileVertexLocation: byId("aiProfileVertexLocation"),
      profileTemperature: byId("aiProfileTemperature"),
      profileMaxTokens: byId("aiProfileMaxTokens"),
      fieldContextWindow: byId("aiFieldContextWindow"),
      detectContextBtn: byId("aiDetectContextBtn"),
      contextWindowHint: byId("aiContextWindowHint"),
      fieldAutoCompress: byId("aiFieldAutoCompress"),
      formatHint: byId("aiFormatHint"),
      clearConfigBtn: byId("aiClearConfigBtn"),
      testConnectionBtn: byId("aiTestConnectionBtn"),
      saveProfileBtn: byId("aiSaveProfileBtn"),
      settingsStatus: byId("aiSettingsStatus")
    };

    function formatTokenCount(value) {
      var num = Math.max(0, Math.round(Number(value) || 0));
      try {
        return num.toLocaleString(isEnglishLocale() ? "en-US" : "zh-CN");
      } catch (_err) {
        return String(num);
      }
    }

    function formatDisplayLabel(formatId) {
      var map = {
        "openai-chat": tr("ai.format.openaiChat", null, "OpenAI Chat Completions (/v1/chat/completions)", "OpenAI Chat Completions (/v1/chat/completions)"),
        "openai-responses": tr("ai.format.openaiResponses", null, "OpenAI Responses API (/v1/responses)", "OpenAI Responses API (/v1/responses)"),
        "anthropic-messages": tr("ai.format.anthropic", null, "Anthropic Messages (/v1/messages)", "Anthropic Messages (/v1/messages)"),
        "gemini-aistudio": tr("ai.format.geminiStudio", null, "Google Gemini AI Studio", "Google Gemini AI Studio"),
        "gemini-vertex": tr("ai.format.geminiVertex", null, "Google Gemini Vertex AI（仅静态 API Key）", "Google Gemini Vertex AI (Static API Key)")
      };
      return map[formatId] || formatId;
    }

    function formatHintText(formatId) {
      var map = {
        "openai-chat": tr("ai.hint.openaiChat", null,
          "兼容 OpenAI、DeepSeek、OpenRouter、SiliconFlow 及符合 /v1/chat/completions 规范的代理地址；默认发送 Authorization: Bearer 请求头。",
          "Compatible with OpenAI, DeepSeek, OpenRouter, and /v1/chat/completions proxies using Authorization: Bearer."),
        "openai-responses": tr("ai.hint.openaiResponses", null,
          "适用于 OpenAI 新版 Responses 接口 (/v1/responses)，请求体使用 instructions 与 input 字段。",
          "Uses OpenAI Responses API (/v1/responses) with instructions and input payload fields."),
        "anthropic-messages": tr("ai.hint.anthropic", null,
          "适用于 Claude (/v1/messages)，自动附带 x-api-key、anthropic-version 与浏览器直连所需请求头。",
          "Uses Anthropic Messages (/v1/messages) with x-api-key, anthropic-version, and browser direct-access header."),
        "gemini-aistudio": tr("ai.hint.geminiStudio", null,
          "使用 Google AI Studio API Key，自动请求 generativelanguage.googleapis.com 的 streamGenerateContent?alt=sse 接口。",
          "Uses Google AI Studio API Key via x-goog-api-key against generativelanguage.googleapis.com."),
        "gemini-vertex": tr("ai.hint.geminiVertex", null,
          "仅使用静态 API Key (x-goog-api-key)，不提供 OAuth 登录。留空 Project ID 可直接用于 Vertex Express Mode；填写 Project ID 与 Location 则构造区域项目静态密钥接口。",
          "Static API key only (x-goog-api-key); no OAuth login. Leave Project ID blank for Express Mode, or set Project ID & Location for regional endpoints.")
      };
      return map[formatId] || "";
    }

    function setStatusText(el, msg, isError) {
      if (!el) return;
      el.textContent = msg || "";
      el.classList.toggle("is-error", Boolean(isError));
    }

    function contextSourceLabel(source) {
      if (source === "manual") return tr("ai.contextSource.manual", null, "手动指定", "Manual");
      if (source === "api") return tr("ai.contextSource.api", null, "接口实时获取", "Fetched from API");
      if (source === "catalog") return tr("ai.contextSource.catalog", null, "模型目录识别", "Matched from catalog");
      return tr("ai.contextSource.default", null, "默认保守估计", "Default estimate");
    }

    function ensureProfileFormatOptions() {
      if (!els.profileFormat) return;
      if (!els.profileFormat.options.length) {
        providers.FORMAT_IDS.forEach(function (fmt) {
          var opt = document.createElement("option");
          opt.value = fmt;
          opt.textContent = formatDisplayLabel(fmt);
          els.profileFormat.appendChild(opt);
        });
      } else {
        Array.prototype.forEach.call(els.profileFormat.options, function (opt) {
          opt.textContent = formatDisplayLabel(opt.value);
        });
      }
    }

    function openSettingsModal() {
      if (!els.settingsModal) return;
      var cfg = configStore.load();
      settingsDraft = {
        activeProfileId: cfg.activeProfileId,
        profiles: cfg.profiles.map(function (p) { return Object.assign({}, p); })
      };
      if (settingsDraft.profiles.length === 0) {
        var starter = providers.createDefaultProfile("openai-chat", {
          name: "OpenAI"
        });
        settingsDraft.profiles.push(starter);
        settingsDraft.activeProfileId = starter.id;
      }
      keyVisible = false;
      setStatusText(els.settingsStatus, "", false);
      renderSettingsModal();
      openModal(els.settingsModal, els.profileApiKey);
    }

    function getDraftActiveProfile() {
      var draft = settingsDraft;
      if (!draft || !draft.profiles.length) return null;
      for (var i = 0; i < draft.profiles.length; i += 1) {
        if (draft.profiles[i].id === draft.activeProfileId) {
          return draft.profiles[i];
        }
      }
      draft.activeProfileId = draft.profiles[0].id;
      return draft.profiles[0];
    }

    function updateContextWindowHintUI(profileObj) {
      var target = profileObj || getDraftActiveProfile();
      if (!target) return;
      var inferred = providers.inferModelContextWindow(target.model, target.format);
      if (els.fieldContextWindow) {
        var autoBase = Number(target.detectedContextWindow) > 0
          ? Number(target.detectedContextWindow)
          : inferred.contextWindow;
        els.fieldContextWindow.placeholder = tr("ai.contextWindowAutoPlaceholder", {
          count: formatTokenCount(autoBase)
        },
        "自动识别（当前约 " + formatTokenCount(autoBase) + " tokens）",
        "Auto (" + formatTokenCount(autoBase) + " tokens)");
      }
      if (els.contextWindowHint) {
        var resolved = providers.resolveContextWindow(target);
        els.contextWindowHint.textContent = tr("ai.contextWindowStatus", {
          count: formatTokenCount(resolved.contextWindow),
          source: contextSourceLabel(resolved.source)
        },
        "当前生效上限：" + formatTokenCount(resolved.contextWindow) + " tokens（来源：" + contextSourceLabel(resolved.source) + "）",
        "Active window: " + formatTokenCount(resolved.contextWindow) + " tokens (" + contextSourceLabel(resolved.source) + ")");
      }
    }

    function findQuickPreset(id) {
      var list = providers && Array.isArray(providers.QUICK_PRESETS) ? providers.QUICK_PRESETS : [];
      for (var i = 0; i < list.length; i++) {
        if (list[i] && list[i].id === id) return list[i];
      }
      return null;
    }

    function quickPresetLabel(preset) {
      if (!preset) return "";
      return tr(preset.labelKey, null, preset.model || preset.id, preset.model || preset.id);
    }

    function markActiveQuickPreset(profileObj) {
      if (!els.presetRow) return;
      var chips = els.presetRow.querySelectorAll("[data-preset]");
      Array.prototype.forEach.call(chips, function (chip) {
        var preset = findQuickPreset(chip.getAttribute("data-preset"));
        var isActive = Boolean(preset && profileObj
          && profileObj.format === preset.format
          && (profileObj.baseUrl || "") === preset.baseUrl
          && (profileObj.model || "") === preset.model);
        chip.classList.toggle("is-active", isActive);
        chip.setAttribute("aria-pressed", isActive ? "true" : "false");
      });
    }

    function applyQuickPreset(preset) {
      var active = getDraftActiveProfile();
      if (!active || !preset) return false;
      syncFormIntoDraft();
      // Changing endpoints must never carry a key issued for another service.
      // This only edits the draft; Cancel leaves the saved profile untouched.
      var sameEndpoint = String(active.baseUrl || "").replace(/\/+$/, "") === String(preset.baseUrl || "").replace(/\/+$/, "");
      if (!sameEndpoint) active.apiKey = "";
      active.format = preset.format;
      active.baseUrl = preset.baseUrl;
      active.model = preset.model;
      // Use the verified catalog as the fallback, allowing live metadata to win.
      active.contextWindow = null;
      active.contextWindowSource = "auto";
      active.detectedContextWindow = null;
      renderSettingsModal();
      setStatusText(els.settingsStatus, tr("ai.presetApplied", { preset: quickPresetLabel(preset) },
        "已填入 " + quickPresetLabel(preset) + "；请确认此接口的 API Key 后保存。",
        "Filled " + quickPresetLabel(preset) + "; confirm the API key for this endpoint, then save."), false);
      return true;
    }

    function syncFormIntoDraft() {
      var p = getDraftActiveProfile();
      if (!p) return;
      p.name = els.profileName ? els.profileName.value.trim() : p.name;
      p.format = els.profileFormat ? els.profileFormat.value : p.format;
      p.baseUrl = els.profileBaseUrl ? els.profileBaseUrl.value.trim() : p.baseUrl;
      p.apiKey = els.profileApiKey ? els.profileApiKey.value.trim() : p.apiKey;
      p.model = els.profileModel ? els.profileModel.value.trim() : p.model;
      p.vertexProject = els.profileVertexProject ? els.profileVertexProject.value.trim() : p.vertexProject;
      p.vertexLocation = els.profileVertexLocation ? els.profileVertexLocation.value.trim() : p.vertexLocation;
      p.temperature = els.profileTemperature && els.profileTemperature.value !== "" ? Number(els.profileTemperature.value) : null;
      p.maxTokens = els.profileMaxTokens && els.profileMaxTokens.value !== "" ? Math.round(Number(els.profileMaxTokens.value)) : null;
      if (els.fieldContextWindow) {
        var rawCtx = els.fieldContextWindow.value.trim();
        var numCtx = rawCtx !== "" ? Math.round(Number(rawCtx)) : 0;
        if (isFinite(numCtx) && numCtx >= 1024) {
          p.contextWindow = numCtx;
          p.contextWindowSource = "manual";
        } else {
          p.contextWindow = null;
          if (p.contextWindowSource === "manual") {
            p.contextWindowSource = p.detectedContextWindow > 0 ? "api" : "";
          }
        }
      }
      if (els.fieldAutoCompress) {
        p.autoCompress = Boolean(els.fieldAutoCompress.checked);
      }
    }

    function renderSettingsModal() {
      var draft = settingsDraft;
      if (!draft) return;
      var active = getDraftActiveProfile();

      if (els.profileList) {
        var frag = document.createDocumentFragment();
        draft.profiles.forEach(function (prof) {
          var btn = document.createElement("button");
          btn.type = "button";
          btn.className = "ai-profile-tab" + (active && prof.id === active.id ? " is-selected" : "");
          btn.textContent = prof.name || prof.model || formatDisplayLabel(prof.format);
          btn.addEventListener("click", function () {
            syncFormIntoDraft();
            draft.activeProfileId = prof.id;
            renderSettingsModal();
          });
          frag.appendChild(btn);
        });
        els.profileList.replaceChildren(frag);
      }

      if (!active) return;

      if (els.profileName) els.profileName.value = active.name || "";
      if (els.profileFormat) {
        ensureProfileFormatOptions();
        els.profileFormat.value = active.format;
        syncCustomSelects(els.profileFormat);
      }
      if (els.profileBaseUrl) {
        els.profileBaseUrl.value = active.baseUrl || providers.DEFAULT_BASE_URLS[active.format] || "";
        els.profileBaseUrl.placeholder = providers.DEFAULT_BASE_URLS[active.format] || "";
      }
      if (els.profileApiKey) {
        els.profileApiKey.type = keyVisible ? "text" : "password";
        els.profileApiKey.value = active.apiKey || "";
      }
      if (els.toggleKeyBtn) {
        els.toggleKeyBtn.textContent = keyVisible
          ? tr("ai.hideKey", null, "隐藏", "Hide")
          : tr("ai.showKey", null, "显示", "Show");
      }
      if (els.profileModel) {
        els.profileModel.value = active.model || providers.DEFAULT_MODELS[active.format] || "";
        els.profileModel.placeholder = providers.DEFAULT_MODELS[active.format] || "";
      }
      if (els.vertexGroup) {
        els.vertexGroup.hidden = active.format !== "gemini-vertex";
      }
      if (els.profileVertexProject) els.profileVertexProject.value = active.vertexProject || "";
      if (els.profileVertexLocation) els.profileVertexLocation.value = active.vertexLocation || "";
      if (els.profileTemperature) els.profileTemperature.value = active.temperature !== null && active.temperature !== undefined ? String(active.temperature) : "";
      if (els.profileMaxTokens) els.profileMaxTokens.value = active.maxTokens !== null && active.maxTokens !== undefined ? String(active.maxTokens) : "";
      if (els.fieldContextWindow) {
        els.fieldContextWindow.value = Number(active.contextWindow) >= 1024 ? String(active.contextWindow) : "";
      }
      if (els.fieldAutoCompress) {
        els.fieldAutoCompress.checked = active.autoCompress !== false;
      }
      updateContextWindowHintUI(active);
      if (els.formatHint) els.formatHint.textContent = formatHintText(active.format);
      markActiveQuickPreset(active);
      if (els.profileDeleteBtn) els.profileDeleteBtn.disabled = draft.profiles.length <= 1;
    }

    function formatValidationError(errors) {
      var labels = errors.map(function (code) {
        if (code === "missing_api_key") return tr("ai.err.missingKey", null, "请填写 API Key", "API Key is required");
        if (code === "missing_model") return tr("ai.err.missingModel", null, "请填写模型名称", "Model name is required");
        if (code === "insecure_http_url") return tr("ai.err.insecureUrl", null, "除本机 localhost 外 Base URL 必须使用 https://", "Base URL must use https:// (except localhost)");
        return tr("ai.err.invalidUrl", null, "Base URL 格式无效", "Invalid Base URL");
      });
      return labels.join("；");
    }

    function maybeProbeActiveProfileContextWindow() {
      var active = configStore.getActiveProfile();
      if (!active || !providers.validateProfile(active).ok) return;
      if (Number(active.contextWindow) >= 1024 || active.contextWindowSource === "api") return;
      providers.fetchModelContextWindow(active).then(function (res) {
        if (!res || !res.live || !(res.contextWindow > 0)) return;
        var latest = configStore.getActiveProfile();
        if (!latest || !["id", "format", "baseUrl", "apiKey", "model", "vertexProject", "vertexLocation", "contextWindow", "contextWindowSource", "detectedContextWindow"]
          .every(function (key) { return latest[key] === active[key]; })) return;
        configStore.upsertProfile(Object.assign({}, latest, {
          detectedContextWindow: res.contextWindow,
          contextWindowSource: Number(latest.contextWindow) >= 1024 ? "manual" : "api"
        }), true);
        onContextWindowChange();
      }).catch(function () {
        // Best-effort probe; catalog estimate stays active
      });
    }

    function detectContextWindowFromModal() {
      syncFormIntoDraft();
      var active = getDraftActiveProfile();
      if (!active) return;
      var draftAtStart = settingsDraft;
      var normalized = providers.normalizeProfile(active);
      setStatusText(els.settingsStatus, tr("ai.detectingContext", null, "正在获取模型上下文窗口大小…", "Detecting model context window…"), false);
      if (els.detectContextBtn) els.detectContextBtn.disabled = true;

      providers.fetchModelContextWindow(normalized).then(function (res) {
        // Ignore responses for a profile or form that changed while probing.
        if (settingsDraft !== draftAtStart || getDraftActiveProfile() !== active) return;
        syncFormIntoDraft();
        var current = providers.normalizeProfile(active);
        var unchanged = ["format", "baseUrl", "apiKey", "model", "vertexProject", "vertexLocation", "contextWindow"]
          .every(function (key) { return current[key] === normalized[key]; });
        if (!unchanged) {
          setStatusText(els.settingsStatus, tr("ai.detectContextChanged", null,
            "配置已更改，请重新获取上下文窗口。",
            "Configuration changed. Detect the context window again."), false);
          return;
        }
        var known = res && res.contextWindow > 0 && (res.live === true || res.source === "catalog");
        if (known) {
          active.contextWindow = null;
          if (els.fieldContextWindow) els.fieldContextWindow.value = "";
          active.detectedContextWindow = res.live === true ? res.contextWindow : null;
          active.contextWindowSource = res.live === true ? "api" : "auto";
        }
        // An unknown-model fallback must never erase a manual or API limit.
        updateContextWindowHintUI(active);
        var resolved = providers.resolveContextWindow(active);
        var vars = { count: formatTokenCount(resolved.contextWindow), source: contextSourceLabel(resolved.source) };
        var status;
        if (!known) {
          status = tr("ai.detectContextUnknown", vars,
            "未能识别此模型的上下文窗口。当前使用 {count} tokens（{source}）；请按服务商说明手动填写。",
            "Could not identify this model's context window. Using {count} tokens ({source}); enter the provider's limit manually.");
        } else if (res.live === true) {
          status = tr("ai.detectContextDone", vars,
            "已从接口获取上下文窗口：{count} tokens",
            "Context window fetched from API: {count} tokens");
        } else {
          status = tr("ai.detectContextCatalog", vars,
            "接口未返回上下文长度，已使用模型目录：{count} tokens。代理限制可能不同，可手动覆盖。",
            "The API did not return a context limit. Using the model catalog: {count} tokens. Proxy limits may differ; you can override this manually.");
        }
        setStatusText(els.settingsStatus, status, !known);
        onContextWindowChange();
      }).catch(function (err) {
        setStatusText(els.settingsStatus, formatProviderError(err), true);
      }).finally(function () {
        if (els.detectContextBtn) els.detectContextBtn.disabled = false;
      });
    }

    function clearSavedConfigWithConfirm() {
      confirmAction({
        kicker: tr("ai.confirmKicker", null, "AI 对话", "AI CHAT"),
        title: tr("ai.clearConfigTitle", null, "清除已保存的 API 密钥？", "Clear saved API keys?"),
        message: tr("ai.clearConfigMsg", null, "将从当前设备本地存储中移除所有已保存的模型配置与 API Key，聊天记录不受影响。", "This removes all saved model profiles and API keys from local storage on this device. Chat history is preserved."),
        cancelLabel: tr("ai.cancel", null, "取消", "Cancel"),
        proceedLabel: tr("ai.clearConfigConfirm", null, "确认清除", "Clear Keys")
      }).then(function (confirmed) {
        if (!confirmed) return;
        configStore.clear();
        var starter = providers.createDefaultProfile("openai-chat", {
          name: "OpenAI"
        });
        settingsDraft = {
          activeProfileId: starter.id,
          profiles: [starter]
        };
        keyVisible = false;
        renderSettingsModal();
        onConfigChange();
        setStatusText(els.settingsStatus, tr("ai.configCleared", null, "已从本地存储清除所有模型配置与 API Key。", "Cleared all saved model profiles and API keys from local storage."), false);
      });
    }

    function saveSettingsFromModal() {
      syncFormIntoDraft();
      var active = getDraftActiveProfile();
      if (!active) return;
      var normalized = providers.normalizeProfile(active);
      var check = providers.validateProfile(normalized);
      if (!check.ok) {
        setStatusText(els.settingsStatus, formatValidationError(check.errors), true);
        return;
      }
      var nextProfiles = settingsDraft.profiles.map(function (p) {
        return providers.normalizeProfile(p);
      });
      configStore.save({
        version: 1,
        activeProfileId: normalized.id,
        profiles: nextProfiles
      });
      onConfigChange();
      setStatusText(els.settingsStatus, tr("ai.settingsSaved", null, "配置已持久保存并设为当前启用方案。", "Configuration saved and activated."), false);
      closeModal(els.settingsModal);
      maybeProbeActiveProfileContextWindow();
    }

    function runConnectionTest() {
      syncFormIntoDraft();
      var active = getDraftActiveProfile();
      if (!active) return;
      var draftAtStart = settingsDraft;
      var normalized = providers.normalizeProfile(active);
      function isCurrentConnectionTest() {
        if (settingsDraft !== draftAtStart || getDraftActiveProfile() !== active) return false;
        syncFormIntoDraft();
        var current = providers.normalizeProfile(active);
        return ["format", "baseUrl", "apiKey", "model", "vertexProject", "vertexLocation", "contextWindow"]
          .every(function (key) { return current[key] === normalized[key]; });
      }
      var check = providers.validateProfile(normalized);
      if (!check.ok) {
        setStatusText(els.settingsStatus, formatValidationError(check.errors), true);
        return;
      }
      setStatusText(els.settingsStatus, tr("ai.testingConnection", null, "正在测试接口连接…", "Testing connection…"), false);
      if (els.testConnectionBtn) els.testConnectionBtn.disabled = true;

      Promise.all([
        providers.testConnection(normalized),
        providers.fetchModelContextWindow(normalized)
      ]).then(function (results) {
        if (!isCurrentConnectionTest()) return;
        var res = results[0];
        var ctxRes = results[1];
        if (ctxRes && ctxRes.contextWindow > 0) {
          if (ctxRes.live === true) {
            active.detectedContextWindow = ctxRes.contextWindow;
            if (!active.contextWindow) {
              active.contextWindowSource = "api";
            }
          } else {
            active.detectedContextWindow = null;
            if (!active.contextWindow) {
              active.contextWindowSource = ctxRes.source || "";
            }
          }
          updateContextWindowHintUI(active);
        }
        setStatusText(els.settingsStatus, tr("ai.testSuccess", { model: res.model },
          "连接成功（" + res.model + "），可保存使用。",
          "Connection succeeded (" + res.model + "). Ready to save."), false);
      }).catch(function (err) {
        if (!isCurrentConnectionTest()) return;
        setStatusText(els.settingsStatus, formatProviderError(err), true);
      }).finally(function () {
        if (els.testConnectionBtn) els.testConnectionBtn.disabled = false;
      });
    }

    function formatProviderError(err) {
      if (!err) return tr("ai.err.unknown", null, "请求失败", "Request failed");
      if (err.code === "output_truncated") {
        return tr("ai.err.truncated", null, "已达到模型输出上限，回答可能不完整。可以继续追问，或在 API 设置中提高最大输出 Token。", "The model reached its output limit, so the answer may be incomplete. Ask it to continue or increase the output token limit in API settings.");
      }
      if (err.code === "response_incomplete") {
        return tr("ai.err.incomplete", null, "连接在回答完成前结束，已保留收到的内容。请重试或继续追问。", "The connection ended before the response finished. Any received text has been kept. Retry or ask it to continue.");
      }
      if (err.code === "context_too_small") {
        return tr("ai.err.contextTooSmall", null,
          "这段对话放不进当前上下文窗口了，连最简提示词加这个问题都超了。可以把问题改短一点，或在 API 设置里调大上下文窗口 / 换一个窗口更大的模型。",
          "This conversation no longer fits the context window, even with the shortest prompt and just your question. Shorten the question, raise the context window in API settings, or switch to a model with a larger window.");
      }
      if (err.code === "content_blocked") {
        return tr("ai.err.blocked", null, "模型的内容策略拦截了本次回答，已保留收到的内容。请调整问题后重试。", "The provider blocked this response under its content policy. Any received text has been kept. Revise your question and retry.");
      }
      if (err.code === "invalid_response") {
        return tr("ai.err.invalidResponse", { detail: err.message },
          "接口返回了无法识别的响应，请检查接口地址或中转服务：" + err.message,
          "The endpoint returned an invalid response. Check its URL or proxy service: " + err.message);
      }
      if (err.code === "auth_error") {
        return tr("ai.err.auth", { detail: err.message },
          "鉴权失败，请检查 API Key、模型权限或 Vertex 接口设置：" + err.message,
          "Authentication failed. Verify your API key and endpoint permissions: " + err.message);
      }
      if (err.code === "rate_limit") {
        return tr("ai.err.rateLimit", { detail: err.message },
          "触发频率或配额限制，请稍后重试：" + err.message,
          "Rate limit or quota reached: " + err.message);
      }
      if (err.code === "network_error") {
        return tr("ai.err.network", { detail: err.message },
          "网络或跨域请求失败，请检查网络、Base URL（HTTPS）或中转站 CORS 配置：" + err.message,
          "Network or CORS error. Check connectivity, HTTPS Base URL, or proxy CORS headers: " + err.message);
      }
      return err.message || String(err);
    }

    function bindEvents() {
      if (els.settingsCloseBtn) els.settingsCloseBtn.addEventListener("click", function () { closeModal(els.settingsModal); });
      if (els.newProfileBtn) {
        els.newProfileBtn.addEventListener("click", function () {
          syncFormIntoDraft();
          var fmt = els.profileFormat ? els.profileFormat.value : "openai-chat";
          var created = providers.createDefaultProfile(fmt, {
            name: tr("ai.newProfileDefaultName", null, "新模型配置", "New Profile")
          });
          settingsDraft.profiles.push(created);
          settingsDraft.activeProfileId = created.id;
          renderSettingsModal();
        });
      }
      if (els.profileDeleteBtn) {
        els.profileDeleteBtn.addEventListener("click", function () {
          var draft = settingsDraft;
          if (!draft || draft.profiles.length <= 1) return;
          var current = getDraftActiveProfile();
          draft.profiles = draft.profiles.filter(function (p) { return p.id !== current.id; });
          draft.activeProfileId = draft.profiles[0] ? draft.profiles[0].id : "";
          renderSettingsModal();
        });
      }
      if (els.presetRow) {
        Array.prototype.forEach.call(els.presetRow.querySelectorAll("[data-preset]"), function (chip) {
          chip.addEventListener("click", function () {
            var preset = findQuickPreset(chip.getAttribute("data-preset"));
            if (preset) applyQuickPreset(preset);
          });
        });
      }
      if (els.profileFormat) {
        els.profileFormat.addEventListener("change", function () {
          var active = getDraftActiveProfile();
          if (!active) return;
          var prevFmt = active.format;
          var nextFmt = els.profileFormat.value;
          syncFormIntoDraft();
          if (!active.baseUrl || active.baseUrl === providers.DEFAULT_BASE_URLS[prevFmt]) {
            active.baseUrl = providers.DEFAULT_BASE_URLS[nextFmt] || "";
          }
          if (!active.model || active.model === providers.DEFAULT_MODELS[prevFmt]) {
            active.model = providers.DEFAULT_MODELS[nextFmt] || "";
          }
          active.format = nextFmt;
          active.detectedContextWindow = null;
          if (active.contextWindowSource !== "manual") {
            active.contextWindowSource = "";
          }
          renderSettingsModal();
        });
      }
      if (els.profileModel) {
        els.profileModel.addEventListener("input", function () {
          var active = getDraftActiveProfile();
          if (!active) return;
          syncFormIntoDraft();
          active.detectedContextWindow = null;
          if (active.contextWindowSource !== "manual") {
            active.contextWindowSource = "";
          }
          updateContextWindowHintUI(active);
          markActiveQuickPreset(active);
        });
      }
      if (els.profileBaseUrl) {
        els.profileBaseUrl.addEventListener("input", function () {
          syncFormIntoDraft();
          markActiveQuickPreset(getDraftActiveProfile());
        });
      }
      if (els.fieldContextWindow) {
        els.fieldContextWindow.addEventListener("input", function () {
          syncFormIntoDraft();
          updateContextWindowHintUI();
        });
      }
      if (els.detectContextBtn) {
        els.detectContextBtn.addEventListener("click", detectContextWindowFromModal);
      }
      if (els.toggleKeyBtn) {
        els.toggleKeyBtn.addEventListener("click", function () {
          keyVisible = !keyVisible;
          if (els.profileApiKey) els.profileApiKey.type = keyVisible ? "text" : "password";
          els.toggleKeyBtn.textContent = keyVisible
            ? tr("ai.hideKey", null, "隐藏", "Hide")
            : tr("ai.showKey", null, "显示", "Show");
        });
      }
      if (els.clearConfigBtn) els.clearConfigBtn.addEventListener("click", clearSavedConfigWithConfirm);
      if (els.testConnectionBtn) els.testConnectionBtn.addEventListener("click", runConnectionTest);
      if (els.saveProfileBtn) els.saveProfileBtn.addEventListener("click", saveSettingsFromModal);
    }

    return {
      modal: els.settingsModal,
      open: openSettingsModal,
      bindEvents: bindEvents,
      ensureProfileFormatOptions: ensureProfileFormatOptions,
      refreshIfOpen: function () {
        if (els.settingsModal && !els.settingsModal.hidden) renderSettingsModal();
      },
      probeActiveProfileContextWindow: maybeProbeActiveProfileContextWindow,
      formatTokenCount: formatTokenCount,
      contextSourceLabel: contextSourceLabel,
      formatProviderError: formatProviderError
    };
  }

  var api = { create: createSettingsUi };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    global.DivinationAiSettingsUi = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
