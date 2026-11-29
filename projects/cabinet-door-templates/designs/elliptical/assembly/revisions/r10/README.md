# Straight rails and full-height stiles · R10

Compare R10 with saved R9 centered arches and R8 Broad Center in index.html. All three show the same 3/4-inch crown. Switching versions preserves camera and opening angle and updates geometry, dimensions and CAD downloads. Earlier revision files remain unchanged.

## Dimensions and construction

- Case and crowned door: 18 × 27 × 6.75 inches / 457.2 × 685.8 × 171.45 mm. Case depth is unchanged at 130.35 mm. The knob projects beyond its local stile face; see validation.json for the complete hardware envelope.
- Door: 17.875 × 27 inches / 454.025 × 685.8 mm; full-height stiles 1.5 inches / 38.1 mm wide.
- Straight top rail: 1.5 inches / 38.1 mm high; bottom rail: 2.25 inches / 57.15 mm high. Both span 14.875 inches / 377.825 mm between stile shoulders, excluding any future tenons.
- Crown: 0.75 inches / 19.05 mm across the full door width; radius 1362.141 mm. Faces are cylindrical, with flat backs. Rails reach 38.1 mm finished thickness at center; their shoulders lie inside the overall door edges and are approximately 24.94 mm thick. Stiles project 3.175 mm beyond the adjoining rail faces. Their base thickness is 22.225 mm / 7/8 inch, with the crown added; the rail base remains 19.05 mm / 3/4 inch. Groove planes are held at their earlier positions.
- One continuous maple-over-core panel. Nominal face and back veneer are each 0.6 mm. Composite base/tongue thickness 6.10 mm and maximum crown thickness 25.15 mm. Shape the core before veneering. No incised perimeter channel.
- Smaller assumed tiger's-eye knob: 1 inch / 25.4 mm diameter, 0.5 inch / 12.7 mm projection from its local stile face.
- Quarter-inch panel groove width retained. Quarter-inch groove depth, clearances and panel tongue thickness remain assumptions.

The crown, straight rails, full-height stiles and continuous panel are user-requested. Rail heights, stile width and knob dimensions are design choices for this comparison. Frame parts meet at shoulders; structural tenons are not modeled. In particular, the retained custom knife mortises cross the rail-to-stile joints: the modeled swing clears, but a buildable hinge and joint arrangement still needs detailing. Do not treat these CAD envelopes as fabrication-ready joinery.

The case retains three 1:6 dovetails at each corner, vertical tail boards, slim interior full pins and original outer half-pins. The open back retains two full-width 419.1 mm French-cleat members. The pair occupies a 3-inch / 76.2 mm band, split centrally at 45 degrees through 19.05 mm stock. Each has 47.625 mm long and 28.575 mm short edges. Fasteners and fitting/kerf allowances are not modeled.

R8 stile and panel tracing patterns do not fit the new component widths. The overall barrel radius is unchanged; rail templates would need to reference the new shoulder positions. No tracing-template files are changed here.

## Materials and validation

European beech uses the supplied board scan's straight-grained strip and the prior finished-color treatment. The quilted maple uses the supplied photograph. Texture scale, finish and stone appearance are illustrative, not selected physical stock. No AI imagery is used. Veneering, mounting and physical fit remain unverified.

The builder checks valid solids, watertight meshes, STEP reimport, body dimensions, full-height stiles, non-overlapping frame parts, panel clearance, cleats, dovetails and nine hinge positions from 0 to 110 degrees. These checks do not establish joint or hardware strength.

Rebuild with CadQuery 2.8, Shapely and trimesh:

```
python source/build_model.py f
```

Serve the revisions directory over HTTP. The viewer loads the three revisions as ES modules. STEP, 3MF and STL are full-size woodworking reference assemblies, not printer layouts. Three.js license: vendor/LICENSE.txt.
