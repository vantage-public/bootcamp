# Message categories

**Shows** table `message_category` (`table/message_category.yaml`): the categories every
project's message board shares (five of our own, plus those moved in from Basecamp, which carry
a *Basecamp id*). No row rules: everyone reads them; the web app can't write them.

**Columns**: *Name*, *Emoji*, *Position* (order in the picker), *Basecamp id*.

**Edit directly**: name, emoji and position are safe; Add makes a category for every project.
Delete only an unused one: messages keep a link to their category.

**Related**: Messages.
