import { Button } from '@jarl-ui/react/button';
import { Checkbox } from '@jarl-ui/react/checkbox';
import { buttonTheme } from '@jarl-ui/theme';

// A Server Component: Jarl's components are client components, so they render here directly.
const Home = () => (
  <main>
    <h1>Jarl with Next.js</h1>

    <form>
      <Checkbox defaultChecked name="newsletter">
        Send me the newsletter
      </Checkbox>

      <div className="actions">
        <Button type="submit" {...buttonTheme({ color: 'blue' })}>
          Subscribe
        </Button>
        <Button type="reset" {...buttonTheme({ variant: 'outline' })}>
          Reset
        </Button>
      </div>
    </form>
  </main>
);

export default Home;
