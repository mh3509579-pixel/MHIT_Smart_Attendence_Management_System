(function () {
  'use strict';

  var MAP = {
    studentsData: 'students',
    classesData: 'classes',
    timetableData: 'timetable',
    studySessions: 'studySessions',
    attendanceSessions: 'attendanceSessions',
    trashData: 'trash'
  };

  var origSet = Storage.prototype.setItem;
  var origGet = Storage.prototype.getItem;

  function readLocal(key) {
    try {
      var raw = origGet.call(localStorage, key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function syncGetAll() {
    try {
      var xhr = new XMLHttpRequest();
      xhr.open('GET', '/api/all', false);
      xhr.setRequestHeader('Accept', 'application/json');
      xhr.send(null);
      if (xhr.status >= 200 && xhr.status < 300) {
        return JSON.parse(xhr.responseText);
      }
    } catch (e) { /* offline / not served by API */ }
    return null;
  }

  var inFlight = {};
  var queued = {};

  function sendNext(resource) {
    if (!(resource in queued)) return;
    var body = queued[resource];
    delete queued[resource];
    inFlight[resource] = true;
    fetch('/api/' + resource, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      keepalive: true
    }).then(function () {
      finish(resource);
    }, function () {
      finish(resource);
    });
  }

  function finish(resource) {
    inFlight[resource] = false;
    if (resource in queued) sendNext(resource);
  }

  function pushResource(resource, arr) {
    if (!Array.isArray(arr)) return;
    queued[resource] = arr;
    if (!inFlight[resource]) sendNext(resource);
  }

  var server = syncGetAll();
  if (server) {
    Object.keys(MAP).forEach(function (key) {
      var resource = MAP[key];
      var srv = server[resource];
      var local = readLocal(key);

      if ((!srv || srv.length === 0) && Array.isArray(local) && local.length > 0) {
        pushResource(resource, local);
      } else if (Array.isArray(srv)) {
        origSet.call(localStorage, key, JSON.stringify(srv));
      }
    });
  }

  Storage.prototype.setItem = function (key, value) {
    origSet.call(this, key, value);
    if (this !== window.localStorage) return;
    var resource = MAP[key];
    if (!resource) return;
    var arr;
    try { arr = JSON.parse(value); } catch (e) { return; }
    pushResource(resource, arr);
  };
})();
