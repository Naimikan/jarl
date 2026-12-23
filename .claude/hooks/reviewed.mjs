// SubagentStop: notes that a reviewer has finished, for guard.mjs to read before a pull request.
import { appendFileSync } from 'node:fs';

import { input, REVIEWS } from './checkout.mjs';

appendFileSync(REVIEWS, `${input.agent_type}\n`);
