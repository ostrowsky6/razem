import { colors, cssVariables } from '@budmat/theme';

/** CSS ze zmiennymi motywu: domyślnie jasny, ciemny przez atrybut albo ustawienie systemu. */
export const themeCss = [
  `:root{${cssVariables('light')}}`,
  `html[data-theme="dark"]{${cssVariables('dark')}}`,
].join('\n');

/**
 * Skrypt uruchamiany przed pierwszym malowaniem strony (bez mignięcia motywu).
 * Czyta wybór z localStorage ("light" | "dark" | "system") i ustawia data-theme.
 */
export const themeBootScript = `(function(){try{var p=localStorage.getItem("bm-theme")||"system";var d=p==="dark"||(p==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);var r=document.documentElement;r.setAttribute("data-theme",d?"dark":"light");r.setAttribute("data-theme-pref",p);var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content",d?"${colors.dark.bg}":"${colors.light.bg}")}catch(e){}})()`;
