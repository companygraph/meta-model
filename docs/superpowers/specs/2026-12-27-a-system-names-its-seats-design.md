# A system names its seats and who holds them

A company gives the people who answer for a system roles of its own: one company has three of them, and the next has others. The landscape pack lets a system name two seats, `owner` and `operator`, so a third role has nowhere to go. Nor can any page say which system a person holds a seat for: a profile lists the seats a person holds, and not what they hold them for. This design gives a system a table of seats, as many as the company has, each with who holds it there or nobody yet.

Status: approved by the owner on December 27, 2026, who chose the system as the page that carries the roles, roles the company names itself and no fixed list, and the seat as what a role is. The names `## Seats` and `Held by` are the writer's, approved with it. Read against this repository at v0.107.0, and tried on a throwaway copy of it.

## Goals and limits

- A company adds a role by writing one seat page, with no change to the pack.
- A role nobody holds yet is visible as open, on the system it is open for.
- Nothing an instance has written becomes invalid.
- It does not put roles on a product, record a history of holders, or say why a role is open.

## Approaches

| Approach | What it gives | What it costs |
| --- | --- | --- |
| A table on `system` naming seats (chosen) | Any number of roles, open ones included, for one system at a time; the checks exist | A role held for a whole product is repeated on each of its systems |
| A new type, `ownership-kind`, named by the same table | A list of the ownership roles alone, with a lighter page for each | A role that also approves a phase or owns a process needs a seat page as well, so it is defined twice |
| The table on core's `product` | One place for a role held for a whole product | A change to core, and a system whose holders differ from its product's cannot say so |
| More fields beside `owner` and `operator` | The least to write | One company's roles become everyone's |

## The decision

`packs/landscape/system-schema.md` gains an optional section, `## Seats`, “Table. One row per seat held for this system and who holds it; its columns are declared below.”

| Column | Required | Type | Description |
| --- | --- | --- | --- |
| `Seat` | Yes | ref → seat | The seat held for this system, by its canonical name |
| `Held by` | No | qualifier → profile | `seats` lists `Seat`. Who holds the seat for this system, by the profile's canonical name. Blank while nobody does. |

A system with one role filled and one open reads:

```markdown
## Seats

| Seat | Held by |
| --- | --- |
| Backend Engineer | Mira Halvorsen |
| Reviewer | |
```

The row draws one edge, from the system to the seat, and the profile qualifies it. A table draws one reference at most, and the seat is the one that is always there.

The profile still says which seats a person holds, and the table says for which system. The opening of the `Held by` description declares the join between the two, so a row naming a profile that does not list the seat fails.

`owner` and `operator` stay as they are: they say which seat is accountable for the system and which one runs it, and a row says who holds that seat here. Turning them into rows would make every instance that uses them rewrite its systems, so it is left to a major release, should one want it.

## Writing rules the schema gains

- A row is written for a seat somebody holds, or should hold, for this system in particular. A seat held alike for every system needs no row.
- A seat several people hold has a row for each, and a pair is written once. A blank row stands only where nobody holds the seat.
- Why a seat is open, who will name its holder and who stands in meanwhile is a question's page, not a cell.
- A running copy writes a row only where somebody else holds the seat there; the rest is the software page's.

## What was tried

The section was added to a copy of this repository, with rows on the example's Billing service, and `node verify/check.mjs` run on each case.

| Rows | Result |
| --- | --- |
| A held seat and an open one | Passes |
| Two people holding one seat | Passes |
| A profile that does not list the seat | Fails, naming the row and the profile (R16) |
| A seat with no page | Fails (R4) |
| The same pair twice | Passes; the writing rule holds it |
| A seat held and also left blank | Passes; the writing rule holds it |

So the change needs no new check. The last two are left to the writing rule until an instance gets one wrong.

## What changes

1. `packs/landscape/system-schema.md`: the section, its columns, the writing rules, and a line in the Purpose.
2. `packs/landscape/README.md`: the paragraph on what a system names, and a line under “Where it departs from its sources” saying that seats and their holders are not part of the exchange with an architecture tool, as `owner` and `operator` have no row in the mapping today.
3. `example/model/systems/billing-service.md`: the two rows above, one held and one open.
4. `verify/landscape.test.mjs`: the passing cases and the two failures.
5. A minor release, since every vendored copy of the pack goes stale. An instance re-pins and has nothing to rewrite.

The builder reads the pictures and the MCP server's answers for a system with the new rows before the release. Neither was tried here.

## Left for later

The same table on `product`, once repeating a holder across a product's systems proves a burden. `owner` and `operator` as rows. A check for a pair written twice, or for a seat both held and blank.
