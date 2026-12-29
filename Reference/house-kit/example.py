"""An invented little house, only to show the kit: one room, bath, porch, sloping roof. Copy it to media-out/<job>/ and change it."""
import os, sys
sys.path.insert(0, os.environ.get('HOUSE_KIT', os.path.dirname(os.path.abspath(__file__))))
from kit import House, page

T, W, D, G = .15, 5.0, 6.0, -.30                       # wall, width (X), depth (Y), ground level


def build(name, porch):
    h = House(name); roof = lambda x, y: 2.6 + .12 * x  # underside, higher on the right
    end = D + 1.8 if porch else D
    h.box('Slab', 'FLOORS', 'concrete', 0, 0, W, D, G, 0)
    if porch: h.box('Porch slab', 'FLOORS', 'pavers', 0, D, W, end, G, -.05)
    h.box('Step', 'SITE', 'concrete', 2.0, end, 3.2, end + .35, G, -.17)
    h.wall('Rear wall', 'x', 0, T, 0, W, 0, roof, [('W1', 1.0, 2.2, .9, 2.1), ('W2', 3.9, 4.5, 1.5, 2.1)])
    h.wall('Front wall', 'x', D - T, D, 0, W, 0, roof, [('D1', 2.1, 3.1, 0, 2.1), ('W3', .5, 1.7, .9, 2.1)])
    h.wall('Left wall', 'y', 0, T, T, D - T, 0, roof, [('W4', 2.4, 3.9, .9, 2.1)]); h.wall('Right wall', 'y', W - T, W, T, D - T, 0, roof)
    h.wall('Bath wall', 'y', 3.3, 3.4, T, 2.1, 0, 2.5); h.wall('Bath front', 'x', 2.1, 2.2, 3.3, W - T, 0, 2.5, [('D2', 3.5, 4.3, 0, 2.1)])
    h.prism('Roof', 'ROOF', 'roof', [(-.6, -.5), (W + .3, -.5), (W + .3, end + .3), (-.6, end + .3)], roof, lambda x, y: roof(x, y) + .12)
    h.prism('Ceiling', 'CEILING', 'white', [(T, T), (W - T, T), (W - T, D - T), (T, D - T)], lambda x, y: roof(x, y) - .03, roof)
    h.box('Gutter', 'ROOF', 'black', -.72, -.5, -.6, end + .3, 2.45, 2.57); h.box('Downpipe', 'ROOF', 'black', -.70, -.45, -.62, -.37, G, 2.45)
    if porch:
        for x in (.1, W - .25): h.prism('Post', 'COLUMNS', 'black', [(x, end - .2), (x + .15, end - .2), (x + .15, end - .05), (x, end - .05)], G, roof)
    h.furn('Bed', .2, .3, 1.7, 2.3, .5, 'fabricl'); h.furn('Table', .5, 3.3, 1.5, 4.1, .75, 'wood'); h.furn('Kitchen', 4.25, 3.0, 4.85, 5.4, .9, 'white')
    h.furn('Basin', 4.4, 1.5, 4.8, 2.0, .85, 'white'); h.furn('Toilet', 4.2, .5, 4.8, .9, .42, 'white')
    h.floor(-8, -4, 13, 16, G); h.floor(0, 0, W, D, 0); h.floor(2.0, end, 3.2, end + .35, -.17)
    if porch: h.floor(0, D, W, end, -.05)
    h.places = {'Path to the door': [2.6, end + 2.2, G, 180], 'Living': [2.8, 5.2, 0, 205], 'Kitchen': [2.6, 3.4, 0, 60], 'Bath': [3.7, 1.8, 0, 140, -.4]}
    h.rooms = [['Bath', 3.4, T, W, 2.2, 0], ['Living and kitchen', 0, 0, W, D, 0], ['Outside', -8, -4, 13, 16, G]] + ([['Porch', 0, D, W, end, -.05]] if porch else [])
    h.facts = f'<p>Invented sample. Inside the walls: {(W - 2 * T) * (D - 2 * T):.1f} square metres.</p>'
    # tests: first the general ones, then one line for every fault anybody ever finds
    h.closed(); h.windows_free(); h.apart('furniture clear of walls', ['Bed', 'Table', 'Kitchen', 'Basin', 'Toilet'], ['Rear wall', 'Left wall', 'Right wall', 'Bath'])
    h.walk([(2.6, end + 2.2, 'path'), (2.6, 5.2, 'door'), (2.6, 3.2, 'living'), (3.8, 2.7, 'kitchen'), (3.8, 1.3, 'bath'), (3.8, 2.7, 'out'), (2.6, 5.2, 'back'), (2.6, end + 2.2, 'path')])
    print(name, 'wall volume', round(h.volume('Rear wall', 'Front wall', 'Left wall', 'Right wall', 'Bath'), 2), 'm3'); return h


if __name__ == '__main__':
    A = [build('With porch', True), build('No porch', False)]
    if any(h.bad for h in A): sys.exit('REPAIR FIRST: ' + str([h.bad for h in A]))
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'media-out', 'house-kit', 'walk.html')
    page(out, [h.data() for h in A], 'Sample house', '<p>Concept design. Not for permit or construction.</p>', north=20, lat=10, centre=(2.5, 3.5), radius=16)
