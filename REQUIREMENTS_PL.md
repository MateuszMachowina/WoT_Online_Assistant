WoT Assistant v8.0 – Dokument Wymagań Biznesowych
==================================================

1. PRZEZNACZENIE APLIKACJI
---------------------------
WoT Assistant to narzędzie analityczne dla graczy World of Tanks, służące do
śledzenia statystyk gracza, analizy wydajności poszczególnych pojazdów,
obliczania wskaźnika WN8 oraz monitorowania postępów w czasie. Aplikacja
umożliwia pobranie danych z serwerów Wargaming, zapisanie ich lokalnie i
przeglądanie w czytelnej, ciemnej formie wizualnej.

2. MODUŁY I FUNKCJE BIZNESOWE
-----------------------------

2.1 Panel Główny (Dashboard)
    - Wyświetlanie kluczowych wskaźników gracza w formie kart statystycznych:
      * WTR Rating – ogólna ocena wydajności gracza
      * Łączna liczba bitew – wszystkie stoczone bitwy
      * Globalny WN8 – uogólni wskaźnik umiejętności, kolorowany w zależności
        od poziomu zaawansowania (Bad, Below Average, Average, Good, Great, Unicum)
      * Procent wygranych bitew (Win Rate)
      * Maksymalne zadane obrażenia w jednej bitwie (z nazwą pojazdu)
      * Maksymalna liczba zniszczeń w jednej bitwie (z nazwą pojazdu)
    - Wyświetlanie nazwy gracza i aktualnego statusu sesji
    - Przejrzysty układ siatki kart z efektem cienia

2.2 Przeglądarka Pojazdów (Tanks)
    - Tabela szczegółowych statystyk dla każdego pojazdu w garage gracza
    - Kolumny tabeli:
      * ID pojazdu (ukryta kolumna sortowania)
      * Ulubiony – zaznaczanie gwiazdką/ptakiem
      * MoE – znaki mistrza armaty (0-3 paski)
      * Narodowość – flaga państwa pochodzenia pojazdu
      * Typ – klasa pojazdu reprezentowana ikoną geometryczną
      * Poziom (Tier) – rzymska cyfra I-XI
      * Nazwa pojazdu – z ikoną pojazdu
      * Liczba bitew na pojazdzie
      * Liczba wygranych bitew
      * WN8 pojazdu – obliczany indywidualnie, wyświetlany jako odznaka z kolorem tła
      * Średnie obrażenia na bitwę
      * Średnie zniszczenia na bitwę
      * Ocena przyjemności (Fun Rating) – gwiazdki 1-5
      * Ocena競技owości (Comp Rating) – gwiazdki 1-5
    - Możliwość sortowania kolumn (numeryczne i alfabetyczne)
    - Domyślne sortowanie po liczbie bitew malejąco
    - Ikony pojazdów pobierane i zapisywane lokalnie (cache)

2.3 System Filtrowania
    - Wyszukiwarka po nazwie pojazdu (tekstowe, natychmiastowe filtrowanie)
    - Filtr poziomów (Tiers) – zaznaczanie wielokrotne: Wszystkie, I, II, III, IV, V, VI, VII, VIII, IX, X, XI
    - Filtr typów pojazdów (Types) – zaznaczanie wielokrotne: Lekki Czołg, Średni Czołg, Ciężki Czołg, Niszczyciel Czołgów, Artyleria
    - Filtr narodowości (Nations) – zaznaczanie wielokrotne: 12 narodowości + Wszystkie
    - Filtr ulubionych – Tylko ulubione / Wszystkie
    - Filtr minimalnej liczby bitew – Wszystkie, Min. 20 bitew, Min. 50 bitew
    - Filtr nowych pojazdów – Wszystkie / Tylko nowe (pojazdy dodane od ostatniej synchronizacji)

2.4 Śledzenie Sesji (Session Tracking)
    - Porównanie aktualnych statystyk z poprzednią sesją
    - Wyświetlanie różnicy (delta) dla: liczby bitew, win rate, WN8
    - Kolorowanie delt: zielony dla wzrostu, czerwony dla spadku
    - Historia do 20 ostatnich sesji z datą, liczbą bitew, WN8 i win rate
    - Karta podsumowująca bieżącą sesję

2.5 Ustawienia (Settings)
    - Wprowadzenie klucza API przez użytkownika w polu tekstowym
    - Wyświetlanie wersji aplikacji
    - Informacja o statusie klucza API (wpisany / brak)
    - Czyszczenie lokalnej pamięci podręcznej ikon
    - Informacje o aplikacji i autorze

2.6 Nawigacja i Zarządzanie Graczami
    - Pasek boczny z nawigacją między modułami: Dashboard, Tanks, Sessions, Settings
    - Wybór gracza z listy wcześniej zsynchronizowanych kont
    - Wpisanie nazwy gracza i synchronizacja danych z serwera
    - Usuwanie gracza i wszystkich jego danych z lokalnej bazy
    - Automatyczne wczytywanie ostatnio używanego gracza przy starcie

3. OBLICZANIA ANALITYCZNE
-------------------------

3.1 Wskaźnik WN8 (per pojazd i globalny)
    - Obliczany na podstawie oczekiwanych wartości (expected values) pobieranych z zewnętrznego źródła XVM
    - Wzór uwzględnia: obrażenia, trafienia, zniszczenia, punkty obrony, wygrane bitwy
    - Normalizacja wyników do skali 0-2450+
    - Per-pojazd: gdy brak oczekiwanych wartości lub liczba bitew = 0, wyświetlany jest znak "-"

3.2 Skala kolorów WN8
    - Poniżej 650: Bad (czerwony)
    - 650-1139: Below Average (pomarańczowy)
    - 1140-1599: Average (żółty)
    - 1600-1999: Good (zielony)
    - 2000-2449: Great (niebieski)
    - 2450 i więcej: Unicum (fioletowy)

3.3 Oceny gwiazdkowe (Fun i Competitiveness)
    - Skala 1-5 gwiazdek dla każdego pojazdu osobno
    - Kolor gwiazd zależny od oceny: 1=czerwony, 2=pomarańczowy, 3=żółty, 4=zielony, 5=fioletowy
    - Możliwość zmiany oceny przez kliknięcie w gwiazdkę w tabeli

3.4 Znaki Mistrza Armaty (MoE)
    - 0 znaków: brak ikony
    - 1 znak: jeden pasek postępu
    - 2 znaki: dwa paski z przerwą
    - 3 znaki: trzy paski z przerwami
    - Ikony renderowane jako pochylone prostokąty z gradientem

4. SYSTEM IKON I WIZUALIZACJI
-----------------------------

4.1 Ikony typów pojazdów (generowane geometrycznie)
    Wszystkie ikony typów są rysowane na kwadratowej płótnie, kolor wypełnienia:
    #8b949e (tekst pomocniczy), tło przezroczyste.

    a) Lekki Czołg (lightTank):
       - Diament (obrócony kwadrat) – 4 wierzchołki tworzące romb
       - Całość wypełniona jednolitym kolorem

    b) Średni Czołg (mediumTank):
       - Diament obrócony o 45 stopni
       - Podzielony pionowo na 2 równe części
       - Pionowa przerwa (gap) między częściami
       - Szerokość diamentu = 55% rozmiaru płótna
       - Grubość przerwy = 1.5 px

    c) Ciężki Czołg (heavyTank):
       - Diament obrócony o 45 stopni
       - Podzielony pionowo na 3 równe części
       - Pionowe przerwy (gaps) między częściami
       - Szerokość diamentu = 60% rozmiaru płótna
       - Grubość przerwy = 1.5 px
       - Szerokość każdej części = (szerokość - 2 * przerwa) / 3

    d) Niszczyciel Czołgów (AT-SPG):
       - Trójkąt skierowany w dół (3 wierzchołki)
       - Wypełniony jednolitym kolorem

    e) Artyleria (SPG):
       - Kwadrat z marginesem 4 px od krawędzi
       - Wypełniony jednolitym kolorem

4.2 Ikony pojazdów (tank icons)
    - Pobierane z serwerów Wargaming na podstawie URL obrazka pojazdu
    - Zapisywane lokalnie w folderze cache pod nazwą: {tank_id}.png
    - Wyświetlane obok nazwy pojazdu w tabeli

4.3 Flagi narodowości
    - Pliki PNG dla 12 narodowości: USA, USSR, UK, Germany, France, Japan,
      China, Poland, Sweden, Italy, Czech, Norway
    - Wyświetlane w kolumnie narodowości w tabeli
    - Skalowane do ~49% oryginalnego rozmiaru

4.4 Ikony MoE (Marks of Excellence)
    - Płótno kwadratowe, tło przezroczyste
    - Kształt: pochylony prostokąt (shear X = -0.35)
    - Gradient wypełnienia: #30363d → #8b949e → #ffffff → #8b949e → #30363d
    - Wysokość paska = 65% rozmiaru, szerokość łączna = 55% rozmiaru
    - Przerwa między paskami = 2 px
    - Liczba pasków odpowiada liczbie znaków MoE (1-3)

4.5 Odznaka WN8 (per pojazd w tabeli)
    - Prostokąt z zaokrąglonymi rogami (promień 10 px)
    - Kolor tła zależny od wartości WN8 z przezroczystością 40%
    - Tekst WN8 biały, pogrubiony, wyśrodkowany
    - Gdy brak danych: wyświetlany znak "-" w kolorze #3d444d

4.6 Pasek win rate (per pojazd w tabeli)
    - Pasek postępu z zaokrąglonymi rogami (promień 4 px)
    - Tło paska: #1c2333
    - Wypełnienie proporcjonalne do win rate
    - Kolor wypełnienia zgodny ze skalą WN8 (win rate * 40 jako wartość WN8)
    - Tekst procentowy wyśrodkowany na pasku

5. LOKALNE PRZECHOWYWANIE DANYCH
-------------------------------

5.1 Baza danych SQLite (plik wot_stats.db)
    Tabele:
    - Players: dane gracza (ID, nazwa, WTR, maksymalne obrażenia, maksymalne zniszczenia)
    - Tanks_Dict: słownik pojazdów (ID, nazwa, poziom, typ, narodowość, URL ikony)
    - Player_Tanks: statystyki gracza na pojazdzie (bitewy, wygrane, obrażenia, zniszczenia, wykrycia, punkty obrony, oceny gwiazdkowe, ulubiony, MoE)
    - Sessions: migawki sesji (czas, liczba bitew, wygrane, WN8, dane pojazdów JSON)

5.2 Pamięć podręczna ikon (folder icons_cache)
    - Pliki PNG nazwane ID pojazdu
    - Automatyczne pobieranie przy braku w cache
    - Możliwość czyszczenia z poziomu ustawień

5.3 Synchronizacja
    - Pobieranie informacji o koncie gracza
    - Pobieranie statystyk globalnych (WTR, bitwy, wygrane, maksymalne obrażenia/zniszczenia)
    - Pobieranie statystyk pojazdów gracza
    - Pobieranie brakujących danych słownikowych pojazdów (partiami po 100)
    - Pobieranie znaków MoE z osiągnięć
    - Zapisywanie migawki sesji po każdej synchronizacji

6. INTERFEJS UŻYTKOWNIKA
-------------------------

6.1 Motyw wizualny
    - Ciemny motyw (dark theme)
    - Kolor tła głównego: #0d1117
    - Kolor tła sekundarnego: #161b22
    - Kolor tła third: #1c2333
    - Kolor obramowania: #30363d
    - Tekst główny: #e6edf3
    - Tekst pomocniczy: #8b949e
    - Akcent: fiolet #7c3aed
    - Czcionka: Segoe UI (interfejs), Consolas (wartości liczbowe)
    - Paski przewijania dostosowane do ciemnego motywu

6.2 Układ aplikacji
    - Pasek boczny nawigacyjny (stała szerokość)
    - Górny pasek z wyborem gracza, przyciskiem synchronizacji i statusem
    - Główny obszar z przełączanymi stronami (stacked widget)
    - Stopka z informacjami o copyright i autorze

6.3 Responsywność i interakcje
    - Efekty najechania na przyciski i wiersze tabeli
    - Alternatywne kolorowanie wierszy tabeli
    - Tooltipy z ciemnym tłem
    - Cień pod kartami statystycznymi

7. WYMAGANIA TECHNICZNE (OGÓLNE)
--------------------------------

- Aplikacja desktopowa z graficznym interfejsem użytkownika
- Lokalna baza danych relacyjna (SQLite)
- Lokalna pamięć podręczna plików graficznych
- Możliwość kompilacji do pojedynczego pliku wykonywalnego (.exe)
- Portabilność – plik konfiguracyjny z kluczem i baza danych obok wykonywalnika
- Obsługa regionu EU serwerów Wargaming (możliwość zmiany na inne regiony)

8. KONFIGURACJA UŻYTKOWNIKA
---------------------------

- Użytkownik wpisuje swój klucz API w ustawieniach aplikacji
- Klucz jest wymagany do pobierania danych statystycznych z serwerów Wargaming
- Klucz jest przechowywany lokalnie w pliku konfiguracyjnym
- Aplikacja działa bez klucza w trybie podglądu danych zapisanych wcześniej

9. JĘZYK I REGION
-----------------

- Interfejs w języku polskim
- Dane statystyczne z regionu EU (api.worldoftanks.eu)
- Format daty i liczb zgodny z lokalnymi ustawieniami
