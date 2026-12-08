const initializeGitHubActivity = (onContentChange) => {
  'use strict';

  /* ── 动态页：GitHub 公共数据 ─────────── */
  var gitHubUser = new URL(
    document.getElementById('ghProfileLink').href,
  ).pathname.split('/')[1];
  var pulseEndpoints = {
    profile: '',
    events: '/events/public?per_page=100',
    repos: '/repos?per_page=30&sort=updated',
  };
  var pulseKeys = Object.keys(pulseEndpoints);
  var pulseLoaded = new Set();
  var pulseData = Object.create(null);
  var pulseCacheRead = false;
  var pulseLoading = false;
  var pulseRetryAt = 0;
  var pulseStatus = document.getElementById('ghUpdated');
  var pulseRetry = document.getElementById('ghRetry');
  var pulseContent = document.getElementById('ghContent');
  var pulseEmpty = document.getElementById('ghChartEmpty');
  var pushList = document.getElementById('ghPushes');
  var repoList = document.getElementById('repoList');

  function localDayKey(date) {
    var month = String(date.getMonth() + 1).padStart(2, '0');
    var day = String(date.getDate()).padStart(2, '0');
    return date.getFullYear() + '-' + month + '-' + day;
  }
  function eventDateLabel(date) {
    var today = new Date();
    if (localDayKey(date) === localDayKey(today)) return '今天';
    today.setDate(today.getDate() - 1);
    if (localDayKey(date) === localDayKey(today)) return '昨天';
    return date.getMonth() + 1 + '月' + date.getDate() + '日';
  }
  function esc(value) {
    return String(value).replace(/[&<>"']/g, function (c) {
      return {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      }[c];
    });
  }
  function repositoryUrl(name) {
    return (
      'https://github.com/' + name.split('/').map(encodeURIComponent).join('/')
    );
  }
  function listMessage(list, message) {
    list.innerHTML =
      '<li><p class="activity-empty">' + esc(message) + '</p></li>';
  }

  function renderEvents(events, fetchedAt) {
    var today = new Date(fetchedAt);
    today.setHours(0, 0, 0, 0);
    var firstDay = new Date(today);
    firstDay.setDate(today.getDate() - 29);
    var firstKey = localDayKey(firstDay),
      lastKey = localDayKey(today);
    document.getElementById('ghRange').textContent =
      firstKey + ' 至 ' + lastKey + ' · 最多 100 条事件';
    var dayMap = Object.create(null);
    var recent = events.filter(function (event) {
      if (!event || !event.created_at) return false;
      var date = new Date(event.created_at);
      if (Number.isNaN(date.getTime())) return false;
      var key = localDayKey(date);
      if (key < firstKey || key > lastKey) return false;
      dayMap[key] = (dayMap[key] || 0) + 1;
      return true;
    });
    var pushes = recent.filter(function (event) {
      return event.type === 'PushEvent';
    });
    document.getElementById('ghStatEvents').textContent = recent.length;
    document.getElementById('ghStatPushes').textContent = pushes.length;
    document.getElementById('ghCalendar').hidden = !recent.length;
    document.getElementById('ghLegend').hidden = !recent.length;
    pulseEmpty.hidden = recent.length > 0;
    if (!recent.length) {
      pulseEmpty.textContent = '该时段暂无公开活动';
      listMessage(pushList, '该时段暂无公开推送');
      return;
    }

    var grid = document.getElementById('ghGrid');
    var cells = document.createDocumentFragment();
    var weekdayOffset = (firstDay.getDay() + 6) % 7;
    for (var i = 0; i < 30; i++) {
      var date = new Date(firstDay);
      date.setDate(firstDay.getDate() + i);
      var key = localDayKey(date),
        count = dayMap[key] || 0;
      var level =
        count >= 10 ? 4 : count >= 6 ? 3 : count >= 3 ? 2 : count > 0 ? 1 : 0;
      var cell = document.createElement('span');
      cell.className = 'contribution-day';
      cell.dataset.l = level;
      if (i === 0) cell.style.gridColumnStart = weekdayOffset + 1;
      cell.textContent =
        i === 0 || date.getDate() === 1
          ? date.getMonth() + 1 + '/' + date.getDate()
          : date.getDate();
      cell.title = key + ' · ' + count + ' 次公开活动';
      cell.setAttribute('role', 'img');
      cell.setAttribute('aria-label', cell.title);
      cells.appendChild(cell);
    }
    grid.replaceChildren(cells);
    var latest = pushes
      .filter(function (event) {
        return event.repo && event.repo.name;
      })
      .slice(0, 8);
    if (!latest.length) {
      listMessage(pushList, '该时段暂无公开推送');
      return;
    }
    pushList.innerHTML = latest
      .map(function (event) {
        var name = event.repo.name;
        var payload = event.payload || {};
        var head = String(payload.head || '');
        var sha =
          /^[0-9a-f]{40}$/i.test(head) && !/^0+$/.test(head) ? head : '';
        var branch = String(payload.ref || '').replace(
          /^refs\/(?:heads|tags)\//,
          '',
        );
        var url = repositoryUrl(name) + (sha ? '/commit/' + sha : '');
        var details = [branch, sha.slice(0, 7)].filter(Boolean).join(' · ');
        return (
          '<li><a class="activity-row" href="' +
          esc(url) +
          '" target="_blank" rel="noopener">' +
          '<span class="activity-row__dot" aria-hidden="true"></span>' +
          '<span class="activity-row__copy"><strong>' +
          esc(name) +
          '</strong>' +
          '<span class="activity-row__meta">' +
          (details ? '<span>' + esc(details) + '</span>' : '') +
          '<time datetime="' +
          esc(event.created_at) +
          '">' +
          esc(eventDateLabel(new Date(event.created_at))) +
          '</time></span></span>' +
          '<svg class="activity-row__external" viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" style="fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round"><path d="M7 17 17 7"/><path d="M8 7h9v9"/></svg>' +
          '</a></li>'
        );
      })
      .join('');
  }

  function renderRepos(repos) {
    var langs = Object.create(null);
    repos.forEach(function (repo) {
      if (repo.language) langs[repo.language] = (langs[repo.language] || 0) + 1;
    });
    var rankedLanguages = Object.keys(langs).sort(function (a, b) {
      return langs[b] - langs[a];
    });
    document.getElementById('repoLang').textContent = rankedLanguages[0] || '–';
    if (!repos.length) {
      listMessage(repoList, '暂无公开仓库');
      return;
    }
    var featured = repos
      .slice()
      .sort(function (a, b) {
        return b.stargazers_count - a.stargazers_count;
      })
      .slice(0, 5);
    repoList.innerHTML = featured
      .map(function (repo) {
        return (
          '<li><div class="repository-distribution__label"><a href="' +
          esc(repositoryUrl(repo.full_name)) +
          '" target="_blank" rel="noopener" title="' +
          esc(repo.description || repo.name) +
          '">' +
          esc(repo.name) +
          '</a><b>' +
          esc(repo.language || '') +
          '</b></div></li>'
        );
      })
      .join('');
  }

  function renderProfile(profile) {
    document.getElementById('ghStatRepos').textContent = profile.public_repos;
    document.getElementById('repoCount').textContent = profile.public_repos;
  }
  var pulseRenderers = {
    profile: renderProfile,
    events: renderEvents,
    repos: renderRepos,
  };
  var pulseCacheKey = 'github-pulse-v1:' + gitHubUser.toLowerCase();
  function renderPulseSection(section, record) {
    if (!record || !Number.isFinite(record.fetchedAt))
      throw new Error('Missing update time');
    var data = record.data;
    if (
      section === 'profile'
        ? !data || typeof data.public_repos !== 'number'
        : !Array.isArray(data)
    ) {
      throw new Error('Unexpected GitHub response');
    }
    pulseRenderers[section](data, record.fetchedAt);
    pulseData[section] = record;
    pulseContent.hidden = false;
  }
  function readPulseCache() {
    if (pulseCacheRead) return;
    pulseCacheRead = true;
    pulseKeys.forEach(function (section) {
      try {
        var record = JSON.parse(
          window.localStorage.getItem(pulseCacheKey + ':' + section),
        );
        if (record) renderPulseSection(section, record);
      } catch (error) {
        /* 损坏的记录交给在线刷新。 */
      }
    });
  }
  function pulseDate(value) {
    return new Date(value).toLocaleString('zh-CN', {
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  function pulseError(response) {
    var status = response.status;
    if (
      status === 429 ||
      (status === 403 &&
        (response.headers.get('X-RateLimit-Remaining') === '0' ||
          response.headers.has('Retry-After')))
    ) {
      var retryAfter = Number(response.headers.get('Retry-After'));
      var resetAt = Number(response.headers.get('X-RateLimit-Reset')) * 1000;
      pulseRetryAt = Math.max(
        pulseRetryAt,
        Date.now() + Math.max(retryAfter || 0, 60) * 1000,
        resetAt || 0,
      );
      return 'GitHub 请求达到限额，可于 ' + pulseDate(pulseRetryAt) + ' 后重试';
    }
    if (status === 404) return 'GitHub 未找到账号或公开数据（404）';
    return 'GitHub 返回 HTTP ' + status;
  }
  function showPulseMessage(section, loading) {
    if (section === 'events') {
      pulseEmpty.textContent = loading
        ? '正在读取公开数据…'
        : '暂时无法读取公开活动，可重试。';
      listMessage(pushList, loading ? '读取中…' : '暂时无法读取公开推送');
    }
    if (section === 'repos')
      listMessage(repoList, loading ? '读取中…' : '暂时无法读取仓库');
  }
  async function loadPulse() {
    var pending = pulseKeys.filter(function (key) {
      return !pulseLoaded.has(key);
    });
    if (pulseLoading || !pending.length) return;
    readPulseCache();
    if (Date.now() < pulseRetryAt) return;
    pulseLoading = true;
    pulseStatus.textContent = pulseContent.hidden
      ? '正在同步 GitHub…'
      : '正在同步 GitHub，当前显示已加载的数据…';
    pulseRetry.disabled = true;
    var controller = new AbortController();
    var timeout = setTimeout(function () {
      controller.abort();
    }, 10000);
    var errors = await Promise.all(
      pending.map(async function (section) {
        if (!pulseData[section]) showPulseMessage(section, true);
        try {
          var response = await fetch(
            'https://api.github.com/users/' +
              gitHubUser +
              pulseEndpoints[section],
            {
              headers: { Accept: 'application/vnd.github+json' },
              signal: controller.signal,
            },
          );
          if (!response.ok) {
            if (!pulseData[section]) showPulseMessage(section, false);
            return pulseError(response);
          }
          var record = { data: await response.json(), fetchedAt: Date.now() };
          renderPulseSection(section, record);
          pulseLoaded.add(section);
          try {
            window.localStorage.setItem(
              pulseCacheKey + ':' + section,
              JSON.stringify(record),
            );
          } catch (error) {
            /* 本地文件可能禁用存储。 */
          }
          return '';
        } catch (error) {
          if (!pulseData[section]) showPulseMessage(section, false);
          if (error.name === 'AbortError') return '连接 GitHub 超时';
          return response ? 'GitHub 返回的数据无法读取' : '无法连接 GitHub';
        }
      }),
    );
    clearTimeout(timeout);
    pulseLoading = false;
    pulseRetry.disabled = false;
    var failures = errors.filter(Boolean);
    pulseRetry.hidden = failures.length === 0;
    var cached = pulseKeys.filter(function (key) {
      return pulseData[key] && !pulseLoaded.has(key);
    });
    if (!failures.length) {
      pulseStatus.textContent = 'GitHub 更新于 ' + pulseDate(Date.now());
    } else {
      var details = Array.from(new Set(failures)).join('；');
      var summary = pulseLoaded.size
        ? 'GitHub 部分数据未更新：'
        : 'GitHub 同步失败：';
      var cacheNote = cached.length
        ? '。显示缓存（最早更新于 ' +
          pulseDate(
            Math.min.apply(
              null,
              cached.map(function (key) {
                return pulseData[key].fetchedAt;
              }),
            ),
          ) +
          '）'
        : '';
      pulseStatus.textContent = summary + details + cacheNote;
    }
    requestAnimationFrame(onContentChange);
  }
  pulseRetry.addEventListener('click', loadPulse);

  return loadPulse;
};
