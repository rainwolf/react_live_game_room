// @vitest-environment jsdom
//
// When a name plays: on coming into view, not on a redraw, never with reduced motion or
// without an effect id. The drawing itself needs a real browser.
import React, {act} from 'react';
import {createRoot} from 'react-dom/client';
import {afterEach, beforeEach, describe, expect, test, vi} from 'vitest';
import User from '../../Classes/UserClass';

let container, root, report, reduced;
const player = (name, nameEffect, extra) => ({name, subscriberLevel: 512, nameColor: {value: 255}, gameData: [], nameEffect, ...extra});
const layers = () => container.querySelectorAll('[aria-hidden=true]').length;
const render = (...users) => act(() => root.render(users.map((u) => <div key={u.name}>{u.userhtml}</div>)));
const see = (el, visible) => report([{target: el, isIntersecting: visible, intersectionRatio: visible ? 1 : 0}]);

beforeEach(() => {
   global.IS_REACT_ACT_ENVIRONMENT = true;
   vi.useFakeTimers();
   reduced = false;
   window.matchMedia = () => ({matches: reduced});
   global.IntersectionObserver = class {
      constructor(cb) {
         window.testReport = cb;
      }
      observe(el) {
         (window.testWatched ||= new Set()).add(el);
      }
      unobserve(el) {
         window.testWatched.delete(el);
      }
   };
   report = (entries) => window.testReport(entries);
   Element.prototype.animate = vi.fn();
   Element.prototype.getBoundingClientRect = () => ({width: 80, height: 18});
   Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {configurable: true, get: () => 80});
   Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {configurable: true, get: () => 18});
   container = document.createElement('div');
   document.body.appendChild(container);
   root = createRoot(container);
});

afterEach(() => {
   act(() => root.unmount());
   container.remove();
   vi.useRealTimers();
});

describe('name effects', () => {
   test('plays on coming into view, ends clean, and plays again after leaving', () => {
      render(new User(player('ann', 1)));
      const [el] = window.testWatched;
      expect(layers()).toBe(0);
      see(el, true);
      expect(layers()).toBe(1);
      expect(el.firstChild.textContent).toBe('ann');
      vi.advanceTimersByTime(5000);
      expect(layers()).toBe(0);
      expect(el.style.color).toBe('');
      see(el, true);
      expect(layers()).toBe(0);
      see(el, false);
      see(el, true);
      expect(layers()).toBe(1);
      see(el, false);
      expect(layers()).toBe(0);
   });

   test('a player joining or an update of the same player does not replay', () => {
      const ann = new User(player('ann', 1));
      render(ann);
      const [el] = window.testWatched;
      see(el, true);
      vi.advanceTimersByTime(5000);
      ann.updateUser(player('ann', 1));
      render(new User(player('aaron', 0)), ann.newInstance());
      expect([...window.testWatched]).toEqual([el]);
      expect(layers()).toBe(0);
   });

   test('is drawn full size while its container is still growing in', () => {
      Element.prototype.getBoundingClientRect = () => ({width: 60, height: 10});
      render(new User(player('ann', 1)));
      const [el] = window.testWatched;
      see(el, true);
      expect(el.querySelector('[aria-hidden]').style.width).toBe('80px');
      expect(el.querySelector('[aria-hidden]').style.lineHeight).toBe('18px');
   });

   test('someone else taking a seat plays, and nothing of the previous name is left', () => {
      const seat = (u) => act(() => root.render(<div key="seat">{u.userhtml}</div>));
      seat(new User(player('ann', 1)));
      const [el] = window.testWatched;
      see(el, true);
      seat(new User(player('bob', 1)));
      expect(layers()).toBe(0);
      see(el, true);
      expect(layers()).toBe(1);
      expect(el.firstChild.textContent).toBe('bob');
   });

   test('leaving the room mid-effect stops watching', () => {
      render(new User(player('ann', 3)));
      const [el] = window.testWatched;
      see(el, true);
      render();
      expect(window.testWatched.size).toBe(0);
      expect(el.querySelector('[aria-hidden]')).toBe(null);
   });

   test('plain name with reduced motion, without an effect, and from an older server', () => {
      reduced = true;
      render(new User(player('ann', 4)));
      see([...window.testWatched][0], true);
      expect(layers()).toBe(0);
      render(new User(player('bob', 0)), new User(player('cat')), new User(player('dan', 99)));
      expect(window.testWatched.size).toBe(0);
      expect(container.textContent).toContain('dan');
   });
});
