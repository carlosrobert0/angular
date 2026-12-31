/**
 * @license
 * Copyright Google LLC All Rights Reserved.
 *
 * Use of this source code is governed by an MIT-style license that can be
 * found in the LICENSE file at https://angular.dev/license
 */
import '@angular/compiler';

import {Component} from '@angular/core';
import {FormControl, FormsModule, ReactiveFormsModule} from '@angular/forms';

import {ssr} from './hydration_utils';

/** Returns the text of the `<option>` elements that have a `selected` attribute. */
function selectedOptions(html: string): string[] {
  return Array.from(html.matchAll(/<option([^>]*)>([^<]*)<\/option>/g))
    .filter(([, attributes]) => /\sselected(=|\s|$)/.test(attributes))
    .map(([, , text]) => text);
}

describe('platform-server forms integration', () => {
  afterAll(() => {
    globalThis['ngServerMode'] = undefined;
  });

  describe('select elements', () => {
    it('should mark the option that matches an `ngModel` value as selected', async () => {
      @Component({
        selector: 'app',
        imports: [FormsModule],
        template: `
          <select [(ngModel)]="value">
            <option value="a">A</option>
            <option value="b">B</option>
          </select>
          <select [(ngModel)]="text">
            <option>E</option>
            <option>F</option>
          </select>
          <select [(ngModel)]="item">
            @for (option of items; track option.name) {
              <option [ngValue]="option">{{ option.name }}</option>
            }
          </select>
        `,
      })
      class App {
        items = [{name: 'C'}, {name: 'D'}];
        value = 'b';
        item = this.items[1];
        text = 'F';
      }

      expect(selectedOptions(await ssr(App))).toEqual(['B', 'F', 'D']);
    });

    it('should mark the option that matches a form control value as selected', async () => {
      @Component({
        selector: 'app',
        imports: [ReactiveFormsModule],
        template: `
          <select [formControl]="value">
            <option value="a">A</option>
            <option value="b">B</option>
          </select>
          <select [formControl]="item">
            @for (option of items; track option.name) {
              <option [ngValue]="option">{{ option.name }}</option>
            }
          </select>
        `,
      })
      class App {
        items = [{name: 'C'}, {name: 'D'}];
        value = new FormControl('b');
        item = new FormControl(this.items[1]);
      }

      expect(selectedOptions(await ssr(App))).toEqual(['B', 'D']);
    });

    it('should mark the selected options of a multiple select', async () => {
      @Component({
        selector: 'app',
        imports: [FormsModule, ReactiveFormsModule],
        template: `
          <select multiple [ngModel]="['a', 'c']">
            <option value="a">A</option>
            <option value="b">B</option>
            <option value="c">C</option>
          </select>
          <select multiple [formControl]="control">
            <option value="d">D</option>
            <option value="e">E</option>
          </select>
        `,
      })
      class App {
        control = new FormControl(['e']);
      }

      expect(selectedOptions(await ssr(App))).toEqual(['A', 'C', 'E']);
    });

    it('should only mark the first of the options that share the value', async () => {
      @Component({
        selector: 'app',
        imports: [FormsModule],
        template: `
          <select [ngModel]="'a'">
            <option value="a">A</option>
            <option value="b">B</option>
            <option value="a">A again</option>
          </select>
        `,
      })
      class App {}

      expect(selectedOptions(await ssr(App))).toEqual(['A']);
    });

    it('should keep a `selected` placeholder if no option matches the value', async () => {
      @Component({
        selector: 'app',
        imports: [FormsModule],
        template: `
          <select [ngModel]="null">
            <option value="" disabled selected>Pick one</option>
            <option value="a">A</option>
          </select>
        `,
      })
      class App {}

      expect(selectedOptions(await ssr(App))).toEqual(['Pick one']);
    });
  });
});
