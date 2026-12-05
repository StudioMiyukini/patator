/**
@id patator.logique.trophees
@do Effets permanents des trophées de Nouvelle partie+ (TRO-01..05, T287) : production, clic, butin de nuit.
@role logique
@layer domaine
*/
import { TROPHEES, type TroId } from '../donnees/vague5';

export const aTrophee = (e: { trophees?: TroId[] }, t: TroId): boolean => !!e.trophees?.includes(t);
export const multProdTrophee = (e: { trophees?: TroId[] }) => (aTrophee(e, 'TRO-01') ? TROPHEES['TRO-01'].mult ?? 1 : 1);
export const multClicTrophee = (e: { trophees?: TroId[] }) => (aTrophee(e, 'TRO-02') ? TROPHEES['TRO-02'].mult ?? 1 : 1);
export const multButinTrophee = (e: { trophees?: TroId[] }) => (aTrophee(e, 'TRO-05') ? TROPHEES['TRO-05'].mult ?? 1 : 1);
