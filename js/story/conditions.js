// Именованные сюжетные условия, чтобы ветки читались как текст, а не как F.a||F.b&&!F.c.

export const marinaKnowsTruth = (f) => Boolean(f.M_calm || f.D_contacted);

export const marriageSaved = (f) =>
  Boolean(f.M_calm || f.D_contacted || f.M_saved_late || f.M_told);

export const headingToDivorce = (f) => Boolean(f.M_pushed) && !marriageSaved(f);
