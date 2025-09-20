import "../../styles/components/our-story.css";

export default function OurStory() {
  return (
    <div className="page-wrapper is-fade-in">
      <section>
        <div className="container is-gap-60 padding-bottom-120">
          <div className="our-story-flex">
            <div className="flex-v-16">
              <div className="our-story-img-wrapper">
                <div className="our-story-img-frame is-left">
                  <img
                    src="/assets/hen-img.png"
                    alt="Hen"
                    className="our-story-img"
                  />
                </div>
                <div className="our-story-logo-wrapper">
                  <img
                    src="/assets/our-story-icon.svg"
                    alt="HomeDive Logo"
                    className="our-story-logo-icon"
                  />
                </div>
                <div className="our-story-img-frame is-right">
                  <img
                    src="/assets/jack-img.png"
                    alt="Jack"
                    className="our-story-img"
                  />
                </div>
              </div>
              <div className="flex-v-8">
                <div
                  className="display-large"
                  style={{ color: "var(--neutral-950)" }}
                >
                  Making Sense of Place
                </div>
                <div
                  className="body-large"
                  style={{ color: "var(--neutral-600)" }}
                >
                  An Open Letter by the HomeDive Founders
                </div>
              </div>
            </div>
            <div
              className="body-small text-center"
              style={{ color: "var(--neutral-800)" }}
            >
              We've all been there: late at night, scrolling through endless
              listings, juggling tabs, trying to make sense of more than square
              footage and glossy photos. The question is never just what house
              but what life — what the streets feel like at dusk, how safe the
              walk home is, whether the schools, the parks, the air itself will
              make you want to stay.
              <br />
              <br />
              The platforms most of us rely on are good at showing you bricks
              and mortar. The number of rooms, the council tax band, the price.
              But again and again, we saw friends and family left guessing about
              the bigger picture. The neighbourhoods behind the listings
              remained opaque. The data was fragmented. The decision, in our
              mind's one of the biggest of anyone's life, was left to gut
              instinct.
              <br />
              <br />
              We felt that frustration ourselves. And eventually, it became too
              much to ignore.
              <br />
              <br />
              Jack had years of experience working with complex datasets,
              building models that could turn messy inputs into something clear
              and usable. Hen had a background in front-end design and
              development, with a focus on making tools simple, intuitive, and
              enjoyable to use. The skills were a natural fit for the problem we
              wanted to solve.
              <br />
              <br />
              That's how HomeDive began: a tool built not in abstraction, but
              out of lived need.
              <br />
              <br />
              We'll always work to keep our data recent and as precise as
              possible. But data has limits. There will be gaps, imperfections,
              questions we don't have the answer to yet. When those moments
              arise, we'd rather you reach out. This is not a black box, it's a
              work in progress. And one we'd love to build with you, not just
              for you.
              <br />
              <br />
              For most people, the free version of HomeDive will be enough to
              start. But if you want to go deeper (with fresher data, richer
              insights, and more ways to make sense of your options) HomeDive+
              unlocks the full set of features. It supports us in pushing the
              product further, and it gives you the clearest possible lens on
              the places you're considering calling home.
              <br />
              <br />
              At its heart, HomeDive isn't about property search. It's about
              removing the guesswork from one of life's biggest decisions. It's
              about giving people the clarity they deserve, so the choice of
              where to live feels less like compromise and more like
              possibility.
              <br />
              <br />
              We built this tool because we needed it ourselves. And we hope it
              helps you see not just houses, but homes, neighbourhoods, and
              futures.
              <br />
              <br />
              Thanks for diving in with us.
              <br />
              <br />
              Hen & Jack
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
