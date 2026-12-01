-- Les ressources de départ : trois salles et deux matériels.
INSERT INTO "ressources" ("id", "nom", "type") VALUES
	('atlas', 'Atlas', 'salle'),
	('boree', 'Borée', 'salle'),
	('cassiopee', 'Cassiopée', 'salle'),
	('videoprojecteur', 'Vidéoprojecteur', 'materiel'),
	('camera', 'Caméra', 'materiel')
ON CONFLICT ("id") DO NOTHING;
