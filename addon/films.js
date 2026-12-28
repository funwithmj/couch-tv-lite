/* Films the picker can suggest. name | year | minutes (approx.) | genres | mood */
window.FILMS = `
The Princess Bride|1987|98|Comedy,Adventure,Romance,Family|Light
Back to the Future|1985|116|Sci-fi,Comedy,Adventure,Family|Light
Paddington 2|2017|104|Family,Comedy,Adventure|Light
Spirited Away|2001|125|Family,Adventure,Animation|Thoughtful
Spider-Man: Into the Spider-Verse|2018|117|Animation,Adventure,Family|Light
The Incredibles|2004|115|Animation,Family,Adventure|Light
Coco|2017|105|Animation,Family,Drama|Thoughtful
WALL-E|2008|98|Animation,Family,Sci-fi|Thoughtful
Toy Story|1995|81|Animation,Family,Comedy|Light
My Neighbor Totoro|1988|86|Animation,Family|Light
Groundhog Day|1993|101|Comedy,Romance|Light
Hot Fuzz|2007|121|Comedy,Mystery|Light
The Grand Budapest Hotel|2014|99|Comedy,Mystery,Drama|Light
Superbad|2007|113|Comedy|Light
Booksmart|2019|102|Comedy|Light
Game Night|2018|100|Comedy,Mystery|Light
Palm Springs|2020|90|Comedy,Romance,Sci-fi|Light
School of Rock|2003|109|Comedy,Family|Light
Knives Out|2019|130|Mystery,Comedy,Thriller|Light
Clue|1985|94|Mystery,Comedy|Light
Se7en|1995|127|Thriller,Mystery,Crime|Tense
Zodiac|2007|157|Thriller,Mystery,Crime|Tense
Gone Girl|2014|149|Thriller,Mystery|Tense
Prisoners|2013|153|Thriller,Crime,Drama|Tense
Sicario|2015|121|Thriller,Crime,Action|Tense
No Country for Old Men|2007|122|Thriller,Crime|Tense
Get Out|2017|104|Horror,Thriller,Mystery|Tense
A Quiet Place|2018|90|Horror,Thriller|Tense
The Shining|1980|146|Horror|Tense
Alien|1979|117|Sci-fi,Horror|Tense
Arrival|2016|116|Sci-fi,Drama,Mystery|Thoughtful
Interstellar|2014|169|Sci-fi,Drama,Adventure|Thoughtful
Blade Runner 2049|2017|164|Sci-fi,Mystery,Drama|Thoughtful
Ex Machina|2014|108|Sci-fi,Thriller|Thoughtful
The Martian|2015|144|Sci-fi,Adventure|Light
Inception|2010|148|Sci-fi,Action,Thriller|Tense
The Matrix|1999|136|Sci-fi,Action|Tense
Mad Max: Fury Road|2015|120|Action,Adventure|Tense
Die Hard|1988|132|Action,Thriller|Tense
The Dark Knight|2008|152|Action,Crime,Thriller|Tense
Top Gun: Maverick|2022|131|Action,Drama|Light
Raiders of the Lost Ark|1981|115|Action,Adventure|Light
The Shawshank Redemption|1994|142|Drama|Thoughtful
Good Will Hunting|1997|126|Drama|Thoughtful
Little Women|2019|135|Drama,Romance|Thoughtful
Past Lives|2023|106|Drama,Romance|Thoughtful
La La Land|2016|128|Romance,Drama,Comedy|Light
Pride & Prejudice|2005|129|Romance,Drama|Light
When Harry Met Sally|1989|96|Romance,Comedy|Light
10 Things I Hate About You|1999|97|Romance,Comedy|Light
Whiplash|2014|106|Drama|Tense
The Social Network|2010|120|Drama|Thoughtful
`.trim().split("\n").map(line => {
  const [name, year, mins, genres, tone] = line.split("|");
  return { id: "f:" + name, name, year: +year, mins: +mins, genres: genres.split(","), tone, film: true };
});

/* Shows: name | first year | minutes per episode (approx.) | genres | mood */
window.FILMS = window.FILMS.concat(`
The Office|2005|22|Comedy|Light
Parks and Recreation|2009|22|Comedy|Light
Brooklyn Nine-Nine|2013|22|Comedy,Mystery|Light
Schitt's Creek|2015|22|Comedy,Family|Light
Ted Lasso|2020|35|Comedy,Drama|Light
The Bear|2022|32|Drama,Comedy|Tense
Abbott Elementary|2021|22|Comedy|Light
Only Murders in the Building|2021|33|Comedy,Mystery|Light
Breaking Bad|2008|48|Drama,Thriller|Tense
Better Call Saul|2015|50|Drama|Thoughtful
Severance|2022|50|Sci-fi,Thriller,Mystery|Tense
Stranger Things|2016|55|Sci-fi,Horror,Mystery|Tense
The Last of Us|2023|55|Drama,Action,Horror|Tense
Fallout|2024|55|Sci-fi,Action|Tense
Sherlock|2010|90|Mystery,Thriller|Tense
The Mandalorian|2019|40|Sci-fi,Action,Family|Light
Avatar: The Last Airbender|2005|23|Animation,Family,Action|Light
Arcane|2021|42|Animation,Action,Drama|Tense
Gravity Falls|2012|22|Animation,Family,Mystery|Light
Black Mirror|2011|60|Sci-fi,Thriller|Thoughtful
Outlander|2014|60|Romance,Drama|Thoughtful
The Haunting of Hill House|2018|55|Horror,Drama|Tense
`.trim().split("\n").map(line => {
  const [name, year, mins, genres, tone] = line.split("|");
  return { id: "s:" + name, name, year: +year, mins: +mins, genres: genres.split(","), tone, show: true, film: true };
}));
