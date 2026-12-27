---
id: 01a12186-4d00-7c74-84cd-5cde349d9b40
---

# System Schema

> Required structure for system files.

## File Location

`model/systems/*.md`

A system owns nothing and nothing owns it, so it is a file. What it runs on or in is its `part-of`, so a terminal moves from one node to another by editing a line and no file moves, and a device that holds no application is a page like any other.

## Frontmatter

| Field | Required | Type | Description |
| --- | --- | --- | --- |
| `id` | Yes | string | What identifies this entity for as long as it exists, in the format `model/identifier.md` declares (R18) |
| `source` | Yes | ref → source | Where this page's facts are mastered, the H1 of a file in `sources/` |
| `source-id` | No | string | The identifier this page has in its source, an element's GUID in an architecture tool. Absent when the source has none. |
| `kind` | Yes | ref → system-kind | What sort of system this is, the H1 of a file in `system-kinds/`; its `element` says which ArchiMate element a system of this kind is |
| `vendor` | No | string | Who makes it, where the model has no page for the party: a name, not a reference. Written only on a system naming no `processor`; where one is named, that page says which party the company's contract is with, and a maker who is another party is named in the tagline. |
| `lifecycle` | No | enum | `planned`, `active`, `retiring` or `retired`. The stage the system is in, not a date: `planned` before it runs, `active` while it does, `retiring` while a successor takes over, `retired` once nothing runs on it. |
| `criticality` | No | enum | `high`, `medium` or `low`. What stops when it stops. |
| `processor` | No | ref → data-processor | The party outside the company that runs it where it handles personal data, the H1 of a file in `data-processors/`; the contract sits on that page |
| `part-of` | No | ref → system | The system this one runs on or in, the H1 of another file in `systems/`: the device a terminal is, the node an application runs on. Written on the part; the whole lists nothing. |
| `instance-of` | No | ref → system | The system this one is a running copy of, the H1 of another file in `systems/`, written on the copy; the software page names nothing. One level deep: the page named leaves `instance-of` empty, so a copy is never a copy of a copy. |
| `environment` | No | ref → environment | Where this system runs, in the path from a developer's machine to the customer, the H1 of a file in `environments/`. Written on a copy, and on a platform, which runs somewhere too. |
| `domain` | No | ref → domain | The area of the company the system belongs to where it realizes no feature, the H1 of a file in `domains/` |
| `realizes` | No | array of ref → feature | The features this system gives, each the H1 of a file in `features/` |
| `serves` | No | array of ref → process | The processes this system carries where no feature names it yet, each the H1 of a process's own file |

## Sections

| Section | Required | Description |
| --- | --- | --- |
| `# [System]` | Yes | The canonical name of the system, as the people who use or run it name it |
| `> [What it does]` | Yes | One-paragraph statement of what the system does and for whom |
| `## Connects to` | No | Table. One row per integration this system takes data over, written on the side that takes it; its columns are declared below. |
| `## Holds` | No | Table. One row per concept this system keeps data of; its columns are declared below. |
| `## Seats` | No | Table. One row per seat held for this system and who holds it; its columns are declared below. |
| `## References` | No | Table. What a reader can open to learn more about the system; its columns are declared below. |

`## Connects to` is a table with these columns:

| Column | Required | Type | Description |
| --- | --- | --- | --- |
| `System` | Yes | ref → system | The system the data comes from, by its canonical name |
| `As` | No | string | The interface the connection goes through, by its own name: `Payment network – Tillpay`. Required where two rows name the same system (R16). |
| `Service` | No | qualifier → service | `provided-by` lists `System`. The service of that system the connection calls, by its canonical name |
| `Carries` | No | qualifier → concept | What the connection carries, by the concept's canonical name |
| `Via` | No | string | How it is carried: a protocol, a file, a message queue |

`## Holds` is a table with these columns:

| Column | Required | Type | Description |
| --- | --- | --- | --- |
| `Concept` | Yes | ref → concept | What the system keeps data of, by its canonical name |
| `Data object` | No | qualifier → data-object | `realizes` lists `Concept`. The representation this system keeps of the concept, by its canonical name |
| `Access` | Yes | enum | `master`, `writes` or `reads`. The one system whose copy leads, a system that writes a copy, or one that only reads (ArchiMate 4, access relationship). |

`## Seats` is a table with these columns:

| Column | Required | Type | Description |
| --- | --- | --- | --- |
| `Seat` | Yes | ref → seat | The seat held for this system, by its canonical name |
| `Held by` | No | qualifier → profile | `seats` lists `Seat`. Who holds the seat for this system, by the profile's canonical name. Blank while nobody does. |

`## References` is a table with these columns:

| Column | Required | Type | Description |
| --- | --- | --- | --- |
| `What` | Yes | string | The kind of document — an operations manual, a vendor's documentation, an architecture view |
| `URL` | Yes | string | Where it is |

## Purpose

A system answers "what does this run on, what does it carry, who owns it and what breaks when it stops?" for whoever plans a replacement, answers for an outage or asks which system masters a customer record. It is the layer below the feature: what IT buys, builds, runs and retires, whatever it is made of. It is not a product, which is what somebody uses on its own, and not a feature, which is what they do with it; a system that gives people something to do realizes a feature, and the feature says what. Which seats a company holds for a system is its own to say: each is a page in `seats/`, and `## Seats` names the ones held for this system, with who holds each or nobody yet.

## Writing rules

- The H1 names the system as the people who run it name it, `Kassensystem`, `Filialsystem`, and
  never by its vendor alone where a word of their own exists; the vendor goes to `vendor`. An
  architecture tool's habit of writing both into one name, `Kassensystem – Tillworks Retail`,
  splits into the H1 and the field. Software a vendor runs and the company only connects to is
  named as its runners name it, which is the vendor's own name for it, `GitHub`, `Cloud Run`,
  and `vendor`, or the `processor` where one is named, still says who stands behind it.
- `vendor` is written only where no `processor` is: a processor is a page with a legal name and a
  contract on it, and a vendor named beside it is, nearly always, the same party written twice,
  once in a form nothing resolves. Where the maker is another party than the one the contract is
  with, a terminal one company makes and an acquirer runs, the tagline names the maker, as a
  word, not a field. A system naming no processor keeps its vendor as a name.
- The tagline says what the system does and for whom, and claims nothing about how well.
- `kind` names what sort of system it is, what it is made of and who runs it, not what it is for:
  a payment terminal is of a kind whose `element` is `device` whatever it runs, and the software on
  it, where that is a system of its own, is of an application kind and `part-of` the terminal.
- `realizes` names features of the products staff and customers open, in the words of those
  features; a system that gives nobody anything to do, a network, a camera, realizes nothing and
  names its `domain`, or the processes it `serves`, instead.
- `## Connects to` is written on the system that takes the data. An exchange both ways is two
  rows, one on each page.
- `## Holds` names concepts, not tables or files, and one system holds a concept as `master`:
  the one whose copy the others are copies of. A row with `writes` or `reads` alone is right where
  the master stands on another system; a concept only one system keeps, as a cache keeps queue
  jobs, is that system's as `master`.
- `## Holds` names a concept once per data object the system keeps of it, and once where it keeps
  none, each at its strongest access: a system that writes a concept reads it too, and a row for
  each would draw one edge twice.
- `## Holds` names the data object the system keeps of the concept where one is modeled, and leaves
  the cell blank where it keeps the concept in no form the model names yet.
- `## Connects to` names the service the connection calls where one is modeled, in the same row as
  the interface it goes through.
- `## Seats` has a row for each seat that answers for this system, whatever the company calls it.
  Whether the seat is accountable for the system or runs it is said on the seat's page, and a
  company that tells the two apart writes two seats.
- `Held by` names one profile: a seat several hold for this system has a row for each, and a pair is
  written once. It is blank only where nobody holds the seat for this system, whoever holds it
  elsewhere; why it is open, who will name its holder and who stands in meanwhile is a question's
  page, not a cell.
- A copy writes a `## Seats` row only for a seat that differs there, as who runs it may; the rest is
  the software page's.
- `instance-of` makes a software that runs in several environments one page for the software and
  one per running copy. The software page carries what is the same wherever it runs: its kind, its
  seats, what it holds and the master's row among it, the services it provides and the features it
  realizes. A copy carries what differs where it runs: its platform, its environment, the seats that
  differ there and the connections it takes there, and repeats nothing the software page says.
- A copy writes no `## Holds` row: the data it keeps is the software's, and a copy that claimed
  `master` beside the software's row is refused by the one-master rule.
- `## Connects to` on a copy names what that copy takes data from there: in production the
  production database, locally the one on the laptop. A connection the software takes everywhere
  is written on the software page once.
- The H1 of a copy names the software and its environment as the people who run it say it,
  `Billing service (production)`, so the two are told apart in every list. A database, a queue or a
  cache is a system too, and its copies follow the same pattern.
- `instance-of` names the same software running elsewhere. Another product in the same role, an
  object store that is one product on a laptop and another in production, is a system of its own,
  with its own kind, vendor or processor and lifecycle, and the service both provide, `provided-by`
  both, is what joins them; a copy's `## Connects to` row names the system of its own environment
  with that service in `Service`.
- The page states no cost, no license count, no version, no port, no command and no log path.
  Those move, and a contract register, a configuration database or a runbook holds them;
  `## References` names the runbook, the log console and the repository whose README carries the
  commands, one row each, so an agent reading the page finds where to look.
