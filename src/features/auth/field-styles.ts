/** Floating-label field chrome shared by the sign-in inputs. The input needs `placeholder=" "`. */
export const FIELD_INPUT =
  "peer h-14 rounded-xl border-input/80 bg-background/70 pt-5 pb-1 pl-11 text-base shadow-xs transition-all duration-200 placeholder:text-transparent hover:border-primary/40 hover:bg-background focus-visible:bg-background focus-visible:shadow-md focus-visible:shadow-primary/10 md:text-base";

export const FIELD_LABEL =
  "pointer-events-none absolute top-1/2 left-11 -translate-y-1/2 origin-left text-sm font-normal text-muted-foreground transition-all duration-200 peer-focus:top-3.5 peer-focus:translate-y-0 peer-focus:scale-[0.78] peer-focus:text-primary peer-[:not(:placeholder-shown)]:top-3.5 peer-[:not(:placeholder-shown)]:translate-y-0 peer-[:not(:placeholder-shown)]:scale-[0.78]";

export const FIELD_ICON =
  "pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-muted-foreground transition-colors duration-200 peer-focus:text-primary";

export const FIELD_ERROR =
  "animate-in fade-in slide-in-from-top-1 flex items-center gap-1.5 pl-1 text-sm text-destructive duration-200";
