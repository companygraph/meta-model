# A system names its seats and who holds them

A company gives the people who answer for a system roles of its own: one company has three of them, and the next has others. The landscape pack lets a system name two seats, `owner` and `operator`, so a third role has nowhere to go. Nor can any page say which system a person holds a seat for: a profile lists the seats a person holds, and not what they hold them for. This design gives a system a table of seats, as many as the company has, each with who holds it there or nobody yet, and the two fields go.

Status: approved by the owner on December 27, 2026, and revised the same day at the owner's word, so that the table replaces `owner` and `operator` instead of standing beside them; the owner approved the revision too. The owner chose the system as the page that carries the roles, roles the company names itself and no fixed list, and the seat as what a role is. Read against this repository at v0.107.0, and tried on a throwaway copy of it.

## Goals and limits

- A company adds a role by writing one seat page, with no change to the pack.
- A role nobody holds yet is visible as open, on the system it is open for.
- One place says who answers for a system.
- A page still carrying `owner` or `operator` fails by the field's name, so no system loses its owner in silence.
- It does not put roles on a product, record a history of holders, or say why a role is open.

## Approaches

| Approach | What it gives | What it costs |
| --- | --- | --- |
| A table on `system` naming seats, in place of the two fields (chosen) | Any number of roles, open ones included, for one system at a time, in one place; the checks exist | Every instance that wrote the fields rewrites those pages; a role held for a whole product is repeated on each of its systems |
| The same table beside the two fields | Nothing to rewrite | Two places say who answers for a system, and a later removal makes every instance change twice |
| A new type, `ownership-kind`, named by the same table | A list of the ownership roles alone, with a lighter page for each | A role that also approves a phase or owns a process needs a seat page as well, so it is defined twice |
| The table on core's `product` | One place for a role held for a whole product | A change to core, and a system whose holders differ from its product's cannot say so |
| More fields like the two | The least to write | One company's roles become everyone's |

## The decision

`packs/landscape/system-schema.md` loses the fields `owner` and `operator` and gains an optional section, `## Seats`, “Table. One row per seat held for this system and who holds it; its columns are declared below.”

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

`owner` and `operator` go because they are the fixed list the table is there to end, and because the four instances read on December 27 show `owner` saying little: each writes one value for it on every system that has it. What goes with them is a mark every reader could rely on, which seat is accountable and which one runs the system. The seat's own page says that now, so a company that tells the two apart has two seats.

## Writing rules the schema gains

- A row is written for each seat that answers for this system, whatever the company calls it. Whether the seat is accountable for the system or runs it is said on the seat's page, and a company that tells the two apart writes two seats.
- A seat several people hold for this system has a row for each, and a pair is written once. A blank row stands only where nobody holds the seat for this system, whoever holds it elsewhere.
- Why a seat is open, who will name its holder and who stands in meanwhile is a question's page, not a cell.
- A running copy writes a row only for a seat that differs there, as who runs it may; the rest is the software page's.

## What was tried

The section was added to a copy of this repository, with rows on the example's Billing service, and `node verify/check.mjs` run on each case.

| Rows | Result |
| --- | --- |
| A held seat and an open one | Passes |
| Two people holding one seat | Passes |
| A profile that does not list the seat | Fails, naming the row and the profile (R16) |
| A seat with no page | Fails (R4) |
| A page still carrying `owner` or `operator` | Fails, naming the field the schema does not declare |
| The same pair twice | Passes; the writing rule holds it |
| A seat held and also left blank | Passes; the writing rule holds it |

So the change needs no new check. With the example and the landscape tests rewritten, every suite passed but the flow lint, whose packages the copy did not have. The last two rows are left to the writing rule until an instance gets one wrong.

## What changes

1. `packs/landscape/system-schema.md`: the two fields go, the section and its columns come, with the writing rules, the two rules on copies that name an owner and an operator, and a line in the Purpose.
2. `packs/landscape/README.md`: the paragraph on what a system names, the line on a running copy, and a line under “Where it departs from its sources” saying that seats and their holders are not part of the exchange with an architecture tool, as the two fields had no row in the mapping.
3. `example/model/systems/billing-service.md` and `beacon-cluster.md`: the fields become rows, one seat held and one open on the first.
4. `verify/landscape.test.mjs` and `verify/diagram.test.mjs`: the passing cases, the failures and the edges.
5. `README.md`: the sentence on the landscape pack's `system`, which lists the two fields.
6. A release whose notes say what breaks and how to rewrite a page.

The readers need no change, tried on the same copy: the parser keeps an edge per row with its holder, the neighborhood picture draws each seat, and the MCP server's `get_entity` names the holder. The system picture draws no seats, as it drew no `owner`. Because the holder qualifies the edge and draws none of its own, asking for the references of a person does not list the systems they hold a seat for; a reader finds those from the seat.

## What an instance does

Its pages with `owner` or `operator` fail once it takes the release, each named by the check. For each, the field becomes a row: the seat it named, and the profile that holds the seat for this system. `upgrade` does not write the rows, because the field never said who the holder is, and a blank would claim that nobody is. Where the field stood in for a role the company had no way to name, the row names that role's seat instead, and which it is the instance's owner decides. Anything an instance's own tools read from the two fields reads the table instead.

## Left for later

The same table on `product`, once repeating a holder across a product's systems proves a burden. A check for a pair written twice, or for a seat both held and blank.
