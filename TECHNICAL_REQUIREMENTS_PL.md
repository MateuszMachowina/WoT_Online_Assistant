WoT Assistant v8.0 – Specyfikacja Wymagań Technicznych
=======================================================

1. ARCHITEKTURA APLIKACJI
-------------------------
Aplikacja typu desktop z graficznym interfejsem użytkownika (GUI).
Architektura wielowarstwowa: warstwa interfejsu, warstwa logiki biznesowej,
warstwa dostępu do danych, warstwa komunikacji zewnętrznej.

2. WARSTWA INTERFEJSU UŻYTKOWNIKA (UI)
-------------------------------------

2.1 Okno główne
    - Tytuł okna: "WoT Stats Assistant"
    - Ikona okna (plik .ico)
    - Minimalne wymiary: 1820 x 800 pikseli
    - Układ: pasek boczny nawigacyjny + główny obszar z przełączanymi stronami

2.2 Pasek boczny (Sidebar)
    - Stała szerokość
    - Tytuł aplikacji i wersja
    - Przyciski nawigacyjne: Dashboard, Tanks, Sessions, Settings
    - Aktywny podświetlony przycisk z wskaźnikiem po lewej
    - Stopka z copyright i linkiem do autora

2.3 Górny pasek (Top Bar)
    - Pole wyboru/wpisania nazwy gracza (rozwijane z historią)
    - Przycisk synchronizacji danych
    - Etykieta statusu (np. "Zalogowany: nick", "Synchronizowanie...")
    - Przyciski rozwijane z możliwością usunięcia gracza z listy

2.4 Strony aplikacji (Stacked Widget)
    - Dashboard: panel główny z kartami statystycznymi
    - Tanks: przeglądarka pojazdów z filtrami i tabelą
    - Sessions: śledzenie sesji i historia
    - Settings: ustawienia aplikacji i klucza API

3. WARSTWA LOGIKI BIZNESOWEJ
-----------------------------

3.1 Zarządzanie graczem
    - Wyszukiwanie gracza po nazwie użytkownika
    - Powiązanie nazwy z identyfikatorem konta
    - Zapis ostatnio używanego gracza
    - Usuwanie gracza i wszystkich powiązanych danych

3.2 Synchronizacja danych
    - Pobieranie statystyk gracza z serwera zewnętrznego
    - Pobieranie statystyk pojazdów gracza
    - Pobieranie słownika pojazdów (nazwa, poziom, typ, narodowość, ikona)
    - Pobieranie znaków MoE (Marks of Excellence)
    - Zapisywanie migawek sesji po każdej synchronizacji
    - Obsługa błędów sieciowych i brak danych

3.3 Obliczenia analityczne
    - Obliczanie wskaźnika WN8 na poziomie pojazdu i globalnym
    - Obliczanie win rate, średnich obrażeń, średnich zniszczeń
    - Obliczanie delt między sesjami (bitewy, win rate, WN8)
    - Mapowanie wartości WN8 na kolory i etykiety umiejętności

3.4 Zarządzanie ocenami użytkownika
    - Ocena przyjemności (Fun): 1-5 gwiazdek per pojazd
    - Ocena競技owości (Comp): 1-5 gwiazdek per pojazd
    - Oznaczanie pojazdów jako ulubione
    - Ręczne ustawianie znaków MoE

4. WARSTWA DOSTĘPU DO DANYCH
-----------------------------

4.1 Baza danych lokalna
    - Baza relacyjna SQLite (plik wot_stats.db)
    - Tabela Players: profile graczy
    - Tabela Tanks_Dict: słownik pojazdów
    - Tabela Player_Tanks: statystyki pojazdów gracza
    - Tabela Sessions: historia sesji
    - Operacje: wstawianie, aktualizacja, pobieranie, usuwanie

4.2 Pamięć podręczna ikon
    - Folder lokalny dla plików graficznych pojazdów
    - Nazewnictwo: {tank_id}.png
    - Automatyczne pobieranie i zapisywanie
    - Mechanizm czyszczenia cache

5. WARSTWA KOMUNIKACJI ZEWNĘTRZNEJ
-----------------------------------

5.1 Klucz API użytkownika
    - Wprowadzany przez użytkownika w ustawieniach aplikacji
    - Przechowywany lokalnie w pliku konfiguracyjnym
    - Wymagany do pobierania aktualnych danych statystycznych
    - Aplikacja działa w trybie offline na zapisanych danych bez klucza

5.2 Endpointy komunikacyjne
    - Wyszukiwanie gracza po nazwie
    - Informacje o koncie gracza (statystyki globalne)
    - Statystyki pojazdów gracza
    - Słownik pojazdów (encyklopedia)
    - Osiągnięcia i znaki MoE
    - Oczekiwane wartości WN8 (źródło zewnętrzne XVM)

6. MODELE DANYCH
----------------

6.1 Gracz (Player)
    - Identyfikator konta
    - Nazwa użytkownika
    - Wskaźnik WTR
    - Maksymalne obrażenia i pojazd
    - Maksymalne zniszczenia i pojazd

6.2 Pojazd (Tank)
    - Identyfikator pojazdu
    - Nazwa
    - Poziom (Tier I-XI)
    - Typ (lekki, średni, ciężki, niszczyciel, artyleria)
    - Narodowość
    - URL ikony

6.3 Statystyki pojazdu gracza (PlayerTankStats)
    - Identyfikator gracza i pojazdu
    - Liczba bitew
    - Liczba wygranych
    - Obrażenia, zniszczenia, wykrycia, punkty obrony
    - Ocena przyjemności (1-5)
    - Ocena競技owości (1-5)
    - Czy ulubiony
    - Znaki MoE (0-3)

6.4 Migawka sesji (SessionSnapshot)
    - Identyfikator sesji
    - Identyfikator gracza
    - Sygnatura czasowa
    - Łączna liczba bitew, wygranych, WN8
    - Dane pojazdów w formacie JSON

7. SYSTEM IKON I WIZUALIZACJI
-----------------------------

7.1 Ikony typów pojazdów (renderowane geometrycznie)
    Wszystkie na kwadratowym płótnie, kolor #8b949e, tło przezroczyste.

    a) Lekki Czołg: diament (romb), 4 wierzchołki, jednolity kolor
    b) Średni Czołg: diament obrócony 45°, 2 części pionowe, przerwa 1.5 px,
       szerokość 55% płótna
    c) Ciężki Czołg: diament obrócony 45°, 3 równe części pionowe, przerwy 1.5 px,
       szerokość 60% płótna, każda część = (szerokość - 2*przerwa) / 3
    d) Niszczyciel Czołgów: trójkąt skierowany w dół, 3 wierzchołki
    e) Artyleria: kwadrat z marginesem 4 px

7.2 Ikony pojazdów
    - Format PNG, nazwa pliku: {tank_id}.png
    - Pobierane z serwera, zapisywane lokalnie

7.3 Flagi narodowości
    - 12 plików PNG (USA, USSR, UK, Germany, France, Japan, China, Poland,
      Sweden, Italy, Czech, Norway)
    - Skalowane do ~49% rozmiaru oryginału

7.4 Ikony MoE
    - Pochylony prostokąt (shear X = -0.35)
    - Gradient: ciemny szary → jasny szary → biały → jasny szary → ciemny szary
    - 1-3 paski z przerwami 2 px, wysokość 65%, szerokość 55%

7.5 Odznaka WN8
    - Prostokąt z zaokrąglonymi rogami, kolor tła zgodny ze skalą WN8
    - Tekst biały, pogrubiony

7.6 Pasek win rate
    - Pasek postępu, wypełnienie proporcjonalne do win rate
    - Kolor zgodny ze skalą WN8 (win rate * 40)

8. SKALA WN8 I KOLORY
---------------------

8.1 Progi wartości WN8
    - < 650: Bad, czerwony (#ef4444)
    - 650-1139: Below Average, pomarańczowy (#f97316)
    - 1140-1599: Average, żółty (#eab308)
    - 1600-1999: Good, zielony (#22c55e)
    - 2000-2449: Great, niebieski (#3b82f6)
    - >= 2450: Unicum, fioletowy (#a855f7)

8.2 Kolory ocen gwiazdkowych
    - 1 gwiazdka: czerwony
    - 2 gwiazdki: pomarańczowy
    - 3 gwiazdki: żółty
    - 4 gwiazdki: zielony
    - 5 gwiazdek: fioletowy

9. FILTROWANIE I SORTOWANIE
---------------------------

9.1 Filtry
    - Tekstowe: nazwa pojazdu
    - Wielokrotny wybór: poziomy (I-XI), typy (5 klas), narodowości (12)
    - Pojedynczy wybór: ulubione, minimalna liczba bitew, nowe pojazdy

9.2 Sortowanie
    - Wszystkie kolumny tabeli sortowalne
    - Sortowanie numeryczne dla wartości liczbowych
    - Domyślne sortowanie: po liczbie bitew malejąco

10. WYMAGANIA DEPLOIEMENTU I DYSTRYBUCJI
-----------------------------------------

10.1 Plik wykonywalny
    - Kompilacja do pojedynczego pliku .exe (PyInstaller)
    - Brak okna konsoli (tryb okienkowy)
    - Ikona aplikacji (.ico)

10.2 Portabilność
    - Plik konfiguracyjny (.env) z kluczem API obok wykonywalnika
    - Baza danych (.db) obok wykonywalnika
    - Folder cache ikon obok wykonywalnika
    - Skrót do wykonywalnika w dowolnej lokalizacji

10.3 Konfiguracja regionu
    - Domyślny region: EU (api.worldoftanks.eu)
    - Możliwość zmiany adresu API w konfiguracji

11. WYMAGANIA ŚRODOWISKOWE
--------------------------

11.1 Środowisko uruchomieniowe
    - Interpreter Python
    - Biblioteka PyQt6 (interfejs graficzny)
    - Biblioteka requests (komunikacja HTTP)
    - Biblioteka python-dotenv (zmienne środowiskowe)

11.2 Narzędzia do budowania
    - PyInstaller (kompilacja do .exe)

11.3 Pliki statyczne
    - Ikona aplikacji (.ico, .png)
    - Arkusz stylów QSS
    - Flagi narodowości (12 plików PNG)
    - Strzałka rozwijanej listy (SVG)

12. BEZPIECZEŃSTWO I PRYWATNOŚĆ
-------------------------------

12.1 Klucz API
    - Przechowywany wyłącznie lokalnie na komputerze użytkownika
    - Nie przesyłany do żadnych zewnętrznych serwerów poza Wargaming
    - Nie zapisywany w chmurze ani nie udostępniany stronom trzecim

12.2 Dane gracza
    - Przechowywane lokalnie w bazie SQLite
    - Nie wysyłane na żadne zewnętrzne serwery
    - Możliwość pełnego usunięcia gracza i jego danych

13. JĘZYK I LOKALIZACJA
------------------------

- Interfejs aplikacji: język polski
- Etykiety statystyk i filtrów: język polski
- Komunikaty statusu i błędów: język polski

14. WERSJONOWANIE
-----------------

- Wersja aplikacji: v8.0
- Informacja o wersji widoczna w ustawieniach i pasku bocznym
