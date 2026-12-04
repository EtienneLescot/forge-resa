-- Une ressource ne peut plus être réservée deux fois au même moment (intention #11).
--
-- La base vérifie chaque nouvelle réservation, et chaque changement de créneau ou de ressource,
-- avant de l'enregistrer : elle la refuse si elle chevauche une réservation de la même ressource.
-- Un créneau va de son début inclus à sa fin exclue : 10 h à 11 h et 11 h à 12 h ne se chevauchent pas.
--
-- Cette migration ne lit ni ne modifie aucune réservation existante : elle réussit même si certaines
-- se chevauchent déjà, et celles-ci restent affichées. Une nouvelle réservation leur est comparée
-- comme aux autres. Une contrainte d'exclusion aurait vérifié les lignes existantes, et donc échoué.
--
-- Le refus porte le code standard d'une violation d'exclusion (23P01) et le nom
-- « reservations_sans_chevauchement », que l'application reconnaît pour afficher le créneau occupé.
CREATE FUNCTION "refuser_un_chevauchement"() RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
	-- Une réservation à la fois par ressource : une demande simultanée sur la même ressource attend
	-- que celle-ci soit enregistrée, puis la voit. Les autres ressources ne sont pas bloquées.
	PERFORM 1 FROM "ressources" WHERE "id" = NEW."ressource_id" FOR NO KEY UPDATE;
	IF EXISTS (
		SELECT 1
		FROM "reservations"
		WHERE "ressource_id" = NEW."ressource_id"
			AND "id" <> NEW."id"
			AND "debut" < NEW."fin"
			AND "fin" > NEW."debut"
	) THEN
		RAISE EXCEPTION 'Le créneau chevauche une réservation existante de la ressource %.', NEW."ressource_id"
			USING ERRCODE = 'exclusion_violation', CONSTRAINT = 'reservations_sans_chevauchement';
	END IF;
	RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "reservations_sans_chevauchement"
BEFORE INSERT OR UPDATE OF "ressource_id", "debut", "fin" ON "reservations"
FOR EACH ROW EXECUTE FUNCTION "refuser_un_chevauchement"();
